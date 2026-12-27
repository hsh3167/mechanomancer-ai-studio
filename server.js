'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');
const { URL } = require('url');

const {
  MECHANOMANCER_SYSTEM_BRIEF,
  DEFAULT_AGENTS,
  QUICK_PROMPTS,
  TASK_TEMPLATES
} = require('./src/presets');
const { detectAllClis, invokeAgentCli } = require('./src/cliAdapters');
const { simulateChatReply, simulateTaskArtifact } = require('./src/simulator');

const PORT = Number(process.env.PORT || 3456);
const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const STATE_FILE = path.join(DATA_DIR, 'studio-state.json');
const DEFAULT_WORKSPACE_DIR = path.join(ROOT_DIR, 'workspace');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(DEFAULT_WORKSPACE_DIR, { recursive: true });

function makeId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function createInitialState() {
  const roomId = 'room_ep01_mechanomancer';
  return {
    settings: {
      executionMode: 'auto', // 'auto' (Live CLI if installed, else Preview Demo), 'live_only', 'demo_only'
      workspaceDir: DEFAULT_WORKSPACE_DIR,
      customCliPaths: { gpt: '', gemini: '', muse: '' },
      systemBrief: MECHANOMANCER_SYSTEM_BRIEF
    },
    agents: DEFAULT_AGENTS,
    rooms: [
      {
        id: roomId,
        name: '#ep01-신작-쇼츠-기획회의',
        topic: 'Mechanomancer Shorts (RM / HM) 기획·물리·3D 단톡방',
        createdAt: new Date().toISOString(),
        messages: [
          {
            id: makeId('msg'),
            role: 'system',
            senderName: 'Mechanomancer Studio',
            timestamp: new Date().toISOString(),
            content:
              '단톡방이 개설되었습니다. 구독 중인 **ChatGPT(Codex)**, **Gemini(Antigravity/Gemini CLI)**, **Meta Muse(Muse Code)**가 한 방에 모였습니다. 상단 **[아이디어 3파전 토론]**을 누르거나 `@gemini`, `@gpt`, `@muse`를 멘션해 대화를 시작해 보세요!'
          }
        ]
      }
    ],
    tasks: TASK_TEMPLATES.map((tpl, idx) => ({
      id: `task_seed_${idx + 1}`,
      roomId,
      title: tpl.title,
      assignee: tpl.assignee,
      targetFile: tpl.targetFile,
      instruction: tpl.instruction,
      status: 'pending',
      executionSource: null,
      resultSummary: '',
      updatedAt: new Date().toISOString()
    }))
  };
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (parsed && Array.isArray(parsed.rooms) && Array.isArray(parsed.agents)) {
        if (!parsed.settings.workspaceDir) {
          parsed.settings.workspaceDir = DEFAULT_WORKSPACE_DIR;
        }
        return parsed;
      }
    }
  } catch (_) {}
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function saveState(state) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

let state = loadState();

function getWorkspaceDir() {
  const dir = state.settings.workspaceDir || DEFAULT_WORKSPACE_DIR;
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function safeResolveWorkspaceFile(relPath) {
  const ws = path.resolve(getWorkspaceDir());
  const cleaned = (relPath || 'output.md').replace(/^[/\\]+/, '');
  const resolved = path.resolve(ws, cleaned);
  if (resolved !== ws && !resolved.startsWith(ws + path.sep)) {
    throw new Error('작업 폴더(workspace) 바깥 경로에는 접근할 수 없습니다.');
  }
  return { ws, resolved, relative: path.relative(ws, resolved).replace(/\\/g, '/') };
}

function listWorkspaceFiles(dirPath, baseDir = dirPath, acc = []) {
  if (!fs.existsSync(dirPath)) return acc;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      listWorkspaceFiles(full, baseDir, acc);
    } else {
      const stat = fs.statSync(full);
      acc.push({
        path: path.relative(baseDir, full).replace(/\\/g, '/'),
        size: stat.size,
        updatedAt: stat.mtime.toISOString()
      });
    }
  }
  return acc.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

function parseTargetAgents(text, activeAgents) {
  const mentioned = [];
  const lower = (text || '').toLowerCase();
  const mentionMap = [
    { id: 'gemini', patterns: ['@gemini', '@제미나이'] },
    { id: 'gpt', patterns: ['@gpt', '@chatgpt', '@codex', '@지피티'] },
    { id: 'muse', patterns: ['@muse', '@뮤즈'] }
  ];

  if (lower.includes('@all') || lower.includes('@전체')) {
    return activeAgents;
  }

  for (const item of mentionMap) {
    if (item.patterns.some((p) => lower.includes(p))) {
      const found = activeAgents.find((a) => a.id === item.id);
      if (found) mentioned.push(found);
    }
  }

  return mentioned.length > 0 ? mentioned : activeAgents;
}

function buildConversationPrompt({ room, agent, userMessage, round, totalRounds }) {
  const activeRoster = state.agents
    .filter((a) => a.enabled)
    .map((a) => `- ${a.name} (${a.handle}): ${a.badge}`)
    .join('\n');

  const historyLines = room.messages
    .slice(-14)
    .map((m) => {
      const tag = m.role === 'user' ? '[PD(사용자)]' : m.role === 'agent' ? `[${m.senderName}]` : '[시스템]';
      return `${tag}: ${m.content}`;
    })
    .join('\n\n');

  let roundDirective =
    '단톡방 동료로서 사용자의 요청과 앞선 대화 흐름을 읽고 당신의 전문 영역에서 핵심만 명확하게 한국어로 답변하세요 (영어 내레이션이나 코드 예시는 원문 유지).';

  if (totalRounds > 1 && round === 1) {
    roundDirective =
      '현재 [1라운드: 각자 제안 및 초기 분석]입니다. 당신의 전문 역할 관점에서 구체적인 아이디어/설계안을 제시하고, 다른 AI 멤버들에게 확인받고 싶은 쟁점을 1가지 던지세요.';
  } else if (totalRounds > 1 && round > 1) {
    roundDirective = `현재 [${round}라운드: 교차 토론 및 최종 합의]입니다. 바로 앞선 다른 AI 멤버들의 발언을 실제로 언급(@멘션)하며 장점과 위험 요소(예: 2D 슬라이드 함정, 세이프존 침범, 단어 수 초과 등)를 비평·보완하고, 팀 전체가 바로 작업에 착수할 수 있는 단일 합의안과 역할 분담으로 정리하세요.`;
  }

  return `${state.settings.systemBrief}

[현재 단톡방 참여 AI 팀원]
${activeRoster}

[당신의 정체성 및 담당 역할]
이름: ${agent.name} (${agent.handle})
전문 분야: ${agent.badge}
세부 지침: ${agent.rolePrompt}

[단톡방 최근 대화 내역]
${historyLines}

[이번 차례 발언 지침]
- 사용자(PD)의 최근 안건: "${userMessage}"
- ${roundDirective}
- 불필요한 인사말은 줄이고 실제 제작 회의처럼 밀도 있게 발언하세요.`;
}

function extractCodeFenceOrBody(rawText, targetFile) {
  const text = (rawText || '').trim();
  if (!text) return '';
  const ext = path.extname(targetFile || '').toLowerCase();

  // For markdown target files, if the whole response is markdown without outer wrapper, keep it clean
  const fenceRegex = /```(?:[a-zA-Z0-9_+-]*)\r?\n([\s\S]*?)```/g;
  const blocks = [];
  let match;
  while ((match = fenceRegex.exec(text)) !== null) {
    blocks.push(match[1].trim());
  }

  if (ext !== '.md' && blocks.length > 0) {
    // Return largest code block for .py, .xml, .json, etc.
    return blocks.sort((a, b) => b.length - a.length)[0];
  }
  return text;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('요청 본문이 너무 큽니다.'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error('유효하지 않은 JSON 요청입니다.'));
      }
    });
    req.on('error', reject);
  });
}

function serveStaticFile(reqPath, res) {
  const normalized = reqPath === '/' ? '/index.html' : reqPath;
  const safePath = path.normalize(normalized).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not Found');
  }

  const ext = path.extname(fullPath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml'
  };

  res.writeHead(200, {
    'Content-Type': mimeTypes[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(fullPath).pipe(res);
}

function shouldUseLiveCli(agentId, cliDetection) {
  const mode = state.settings.executionMode || 'auto';
  if (mode === 'demo_only') return false;
  const info = cliDetection.clis[agentId];
  if (mode === 'live_only') return true; // Will throw helpful install/login error if missing
  return Boolean(info && info.installed && info.binaryPath);
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;

    // 1. CLI Status & Diagnostics
    if (req.method === 'GET' && pathname === '/api/status') {
      const detection = detectAllClis(state.settings.customCliPaths);
      return sendJson(res, 200, {
        ...detection,
        executionMode: state.settings.executionMode,
        workspaceDir: getWorkspaceDir()
      });
    }

    // 2. Full Studio Bootstrap
    if (req.method === 'GET' && pathname === '/api/bootstrap') {
      const detection = detectAllClis(state.settings.customCliPaths);
      const files = listWorkspaceFiles(getWorkspaceDir());
      return sendJson(res, 200, {
        settings: {
          ...state.settings,
          workspaceDir: getWorkspaceDir()
        },
        cliStatus: detection,
        agents: state.agents,
        rooms: state.rooms,
        tasks: state.tasks,
        files,
        quickPrompts: QUICK_PROMPTS,
        taskTemplates: TASK_TEMPLATES
      });
    }

    // 3. Create Room
    if (req.method === 'POST' && pathname === '/api/rooms') {
      const body = await readJsonBody(req);
      const rawName = (body.name || '새-쇼츠-기획방').trim();
      const name = rawName.startsWith('#') ? rawName : `#${rawName}`;
      const room = {
        id: makeId('room'),
        name,
        topic: (body.topic || 'Mechanomancer Shorts 에피소드 기획·제작').trim(),
        createdAt: new Date().toISOString(),
        messages: [
          {
            id: makeId('msg'),
            role: 'system',
            senderName: 'Mechanomancer Studio',
            timestamp: new Date().toISOString(),
            content: `${name} 단톡방이 열렸습니다. 주제를 던지거나 상단 원클릭 토론 프리셋을 눌러 회의를 시작하세요.`
          }
        ]
      };
      state.rooms.unshift(room);
      saveState(state);
      return sendJson(res, 201, { room });
    }

    // 4. Clear Room Messages
    if (req.method === 'POST' && pathname.match(/^\/api\/rooms\/[^/]+\/clear$/)) {
      const roomId = pathname.split('/')[3];
      const room = state.rooms.find((r) => r.id === roomId);
      if (!room) return sendJson(res, 404, { error: '단톡방을 찾을 수 없습니다.' });
      room.messages = [
        {
          id: makeId('msg'),
          role: 'system',
          senderName: 'Mechanomancer Studio',
          timestamp: new Date().toISOString(),
          content: '대화 내역을 초기화했습니다. 새로운 에피소드 회의를 시작하세요.'
        }
      ];
      saveState(state);
      return sendJson(res, 200, { room });
    }

    // 5. Stream Group Chat / Multi-Round Debate via SSE
    if (req.method === 'POST' && pathname === '/api/chat/stream') {
      const body = await readJsonBody(req);
      const room = state.rooms.find((r) => r.id === body.roomId) || state.rooms[0];
      if (!room) return sendJson(res, 404, { error: '단톡방이 없습니다.' });

      const content = (body.message || '').trim();
      if (!content) return sendJson(res, 400, { error: '메시지를 입력하세요.' });

      const mode = body.mode || 'roundtable'; // 'roundtable' | 'debate'
      const totalRounds = mode === 'debate' ? Math.min(Math.max(Number(body.rounds) || 2, 1), 3) : 1;

      const userMsg = {
        id: makeId('msg'),
        role: 'user',
        senderName: 'PD (나)',
        timestamp: new Date().toISOString(),
        content
      };
      room.messages.push(userMsg);
      saveState(state);

      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive'
      });

      const sendEvent = (event, data) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      sendEvent('user_message', { message: userMsg });

      const activeAgents = state.agents.filter((a) => a.enabled);
      const participants = parseTargetAgents(content, activeAgents);
      const cliDetection = detectAllClis(state.settings.customCliPaths);
      const workspaceDir = getWorkspaceDir();

      let aborted = false;
      req.on('close', () => {
        aborted = true;
      });

      for (let round = 1; round <= totalRounds; round++) {
        if (aborted) break;
        if (totalRounds > 1) {
          sendEvent('round_start', { round, totalRounds });
        }

        for (const agent of participants) {
          if (aborted) break;
          const useLive = shouldUseLiveCli(agent.id, cliDetection);
          const tempMsgId = makeId('msg');

          sendEvent('agent_start', {
            messageId: tempMsgId,
            agentId: agent.id,
            senderName: agent.name,
            handle: agent.handle,
            badge: agent.badge,
            color: agent.color,
            round,
            totalRounds,
            source: useLive ? 'live-cli' : 'preview-sim'
          });

          let replyText = '';
          let sourceTag = useLive ? 'live-cli' : 'preview-sim';

          try {
            if (useLive) {
              const prompt = buildConversationPrompt({
                room,
                agent,
                userMessage: content,
                round,
                totalRounds
              });
              replyText = await invokeAgentCli({
                agentId: agent.id,
                cliInfo: cliDetection.clis[agent.id],
                prompt,
                workspaceDir,
                allowWrite: false,
                onDelta: (delta) => {
                  if (!aborted) {
                    sendEvent('agent_delta', { messageId: tempMsgId, delta });
                  }
                }
              });
            } else {
              // Smooth typing simulation in preview mode so roundtable rhythm feels alive
              await new Promise((r) => setTimeout(r, 420));
              const recentTranscript = room.messages
                .slice(-4)
                .map((m) => m.content)
                .join('\n');
              replyText = simulateChatReply({
                agent,
                userMessage: content,
                round,
                totalRounds,
                recentTranscript
              });
            }
          } catch (err) {
            sourceTag = 'error';
            replyText = `⚠️ **${agent.name} CLI 호출 오류**: ${err.message}\n\n좌측 하단 **[Windows CLI 연결 가이드]**에서 설치 및 로그인(\`${
              cliDetection.clis[agent.id]?.loginCmdWin || agent.id
            }\`) 상태를 확인하거나, 상단 실행 모드를 **자동(미설치 시 미리보기)**로 전환해 보세요.`;
          }

          const savedMsg = {
            id: tempMsgId,
            role: 'agent',
            agentId: agent.id,
            senderName: agent.name,
            handle: agent.handle,
            badge: agent.badge,
            color: agent.color,
            round: totalRounds > 1 ? round : null,
            source: sourceTag,
            timestamp: new Date().toISOString(),
            content: replyText
          };
          room.messages.push(savedMsg);
          saveState(state);

          if (!aborted) {
            sendEvent('agent_done', { message: savedMsg });
          }
        }
      }

      if (!aborted) {
        sendEvent('stream_complete', { roomId: room.id });
        res.end();
      }
      return;
    }

    // 6. Create Delegated Task
    if (req.method === 'POST' && pathname === '/api/tasks') {
      const body = await readJsonBody(req);
      if (!body.title || !body.assignee) {
        return sendJson(res, 400, { error: '업무 제목과 담당 AI를 선택하세요.' });
      }
      const task = {
        id: makeId('task'),
        roomId: body.roomId || (state.rooms[0] && state.rooms[0].id),
        title: body.title.trim(),
        assignee: body.assignee,
        targetFile: (body.targetFile || `ep01-short/${Date.now()}_output.md`).trim(),
        instruction: (body.instruction || body.title).trim(),
        status: 'pending',
        executionSource: null,
        resultSummary: '',
        updatedAt: new Date().toISOString()
      };
      state.tasks.unshift(task);
      saveState(state);
      return sendJson(res, 201, { task });
    }

    // 7. Delete Task
    if (req.method === 'DELETE' && pathname.match(/^\/api\/tasks\/[^/]+$/)) {
      const taskId = pathname.split('/')[3];
      state.tasks = state.tasks.filter((t) => t.id !== taskId);
      saveState(state);
      return sendJson(res, 200, { ok: true });
    }

    // 8. Run Delegated Task (Writes actual files into workspace/)
    if (req.method === 'POST' && pathname.match(/^\/api\/tasks\/[^/]+\/run$/)) {
      const taskId = pathname.split('/')[3];
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return sendJson(res, 404, { error: '업무를 찾을 수 없습니다.' });

      const agent = state.agents.find((a) => a.id === task.assignee) || state.agents[0];
      const room = state.rooms.find((r) => r.id === task.roomId) || state.rooms[0];
      const { ws, resolved, relative } = safeResolveWorkspaceFile(task.targetFile);
      task.targetFile = relative;
      task.status = 'running';
      task.updatedAt = new Date().toISOString();
      saveState(state);

      const cliDetection = detectAllClis(state.settings.customCliPaths);
      const useLive = shouldUseLiveCli(agent.id, cliDetection);

      try {
        fs.mkdirSync(path.dirname(resolved), { recursive: true });
        let summaryText = '';

        if (useLive) {
          const roomContext = room
            ? room.messages
                .slice(-10)
                .map((m) => `[${m.senderName}]: ${m.content}`)
                .join('\n\n')
            : '';

          const taskPrompt = `${state.settings.systemBrief}

[당신의 역할]
${agent.name} (${agent.badge}) — ${agent.rolePrompt}

[단톡방 최근 합의 맥락]
${roomContext}

[위임받은 실제 파일 제작 업무]
- 업무명: ${task.title}
- 저장할 상대 파일 경로: ${relative}
- 세부 지시사항: ${task.instruction}

워크스페이스 내 "${relative}" 파일을 직접 생성·저장하고, 응답에도 파일의 완성된 전체 내용을 코드블록으로 함께 출력한 뒤 마지막에 2문장으로 작업 요약을 적어 주세요.`;

          const beforeMtime = fs.existsSync(resolved) ? fs.statSync(resolved).mtimeMs : 0;
          const cliOutput = await invokeAgentCli({
            agentId: agent.id,
            cliInfo: cliDetection.clis[agent.id],
            prompt: taskPrompt,
            workspaceDir: ws,
            allowWrite: true
          });

          const afterExists = fs.existsSync(resolved);
          const afterMtime = afterExists ? fs.statSync(resolved).mtimeMs : 0;

          // Fallback write if CLI sandbox soft-denied direct disk write and printed content instead
          if (!afterExists || afterMtime === beforeMtime) {
            const extracted = extractCodeFenceOrBody(cliOutput, relative);
            if (extracted) {
              fs.writeFileSync(resolved, extracted, 'utf8');
            }
          }

          task.executionSource = 'live-cli';
          summaryText = `${agent.name} (구독 CLI)가 \`${relative}\` 파일을 생성했습니다.`;
          task.resultSummary = cliOutput.slice(0, 500);
        } else {
          await new Promise((r) => setTimeout(r, 550));
          const simulated = simulateTaskArtifact({ task, agent });
          fs.writeFileSync(resolved, simulated.fileContent, 'utf8');
          task.executionSource = 'preview-sim';
          summaryText = simulated.summary;
          task.resultSummary = simulated.summary;
        }

        task.status = 'done';
        task.updatedAt = new Date().toISOString();

        if (room) {
          room.messages.push({
            id: makeId('msg'),
            role: 'agent',
            agentId: agent.id,
            senderName: agent.name,
            handle: agent.handle,
            badge: agent.badge,
            color: agent.color,
            source: task.executionSource,
            timestamp: new Date().toISOString(),
            content: `✅ **[위임 업무 완료: ${task.title}]**\n\n${summaryText}\n우측 **[산출물 파일]** 탭에서 \`${relative}\` 내용을 바로 확인하실 수 있습니다.`
          });
        }

        saveState(state);
        return sendJson(res, 200, {
          task,
          files: listWorkspaceFiles(ws),
          room
        });
      } catch (err) {
        task.status = 'failed';
        task.resultSummary = err.message;
        task.updatedAt = new Date().toISOString();
        saveState(state);
        return sendJson(res, 500, { error: err.message, task });
      }
    }

    // 9. List & Read Workspace Files
    if (req.method === 'GET' && pathname === '/api/files') {
      return sendJson(res, 200, {
        workspaceDir: getWorkspaceDir(),
        files: listWorkspaceFiles(getWorkspaceDir())
      });
    }

    if (req.method === 'GET' && pathname === '/api/files/content') {
      const rel = parsedUrl.searchParams.get('path');
      if (!rel) return sendJson(res, 400, { error: '파일 경로가 필요합니다.' });
      const { resolved, relative } = safeResolveWorkspaceFile(rel);
      if (!fs.existsSync(resolved)) {
        return sendJson(res, 404, { error: '파일이 존재하지 않습니다.' });
      }
      const content = fs.readFileSync(resolved, 'utf8');
      return sendJson(res, 200, { path: relative, content });
    }

    // 10. Update Settings & Agent Roles
    if (req.method === 'POST' && pathname === '/api/settings') {
      const body = await readJsonBody(req);
      if (body.executionMode) {
        state.settings.executionMode = body.executionMode;
      }
      if (typeof body.workspaceDir === 'string' && body.workspaceDir.trim()) {
        const targetWs = path.resolve(body.workspaceDir.trim());
        fs.mkdirSync(targetWs, { recursive: true });
        state.settings.workspaceDir = targetWs;
      }
      if (typeof body.systemBrief === 'string') {
        state.settings.systemBrief = body.systemBrief;
      }
      if (body.customCliPaths && typeof body.customCliPaths === 'object') {
        state.settings.customCliPaths = {
          ...state.settings.customCliPaths,
          ...body.customCliPaths
        };
      }
      if (Array.isArray(body.agents)) {
        state.agents = body.agents;
      }
      saveState(state);
      return sendJson(res, 200, {
        settings: state.settings,
        agents: state.agents,
        cliStatus: detectAllClis(state.settings.customCliPaths),
        files: listWorkspaceFiles(getWorkspaceDir())
      });
    }

    // Static frontend
    if (req.method === 'GET') {
      return serveStaticFile(pathname, res);
    }

    sendJson(res, 404, { error: 'Not Found' });
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Internal Server Error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n========================================================`);
  console.log(`  Mechanomancer AI Studio (구독형 AI 단톡방 & 쇼츠 제작소)`);
  console.log(`  Local URL : http://localhost:${PORT}`);
  console.log(`  Workspace : ${getWorkspaceDir()}`);
  console.log(`========================================================\n`);
});
