'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');
const { URL } = require('url');

const {
  MECHANOMANCER_SYSTEM_BRIEF,
  BASE_AGENTS,
  PROJECT_PROFILES,
  buildRoomAgents
} = require('./src/presets');
const { detectAllClis, invokeAgentCli } = require('./src/cliAdapters');
const { simulateChatReply, simulateTaskArtifact } = require('./src/simulator');
const {
  estimateTokensFromText,
  summarizeLedgerEvents,
  fetchSubscriptionQuotas
} = require('./src/usageTracker');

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

function slugifyFolder(name) {
  const cleaned = String(name || 'project')
    .replace(/^#+/, '')
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .replace(/\s+/g, '-');
  return cleaned || `project-${Date.now().toString(36)}`;
}

function cloneRoles(profileId) {
  const prof = PROJECT_PROFILES[profileId] || PROJECT_PROFILES.general;
  return JSON.parse(JSON.stringify(prof.roles));
}

function createInitialState() {
  const mmRoomId = 'room_ep01_mechanomancer';
  const mmWorkspace = path.join(DEFAULT_WORKSPACE_DIR, 'ep01-mechanomancer-shorts');
  fs.mkdirSync(mmWorkspace, { recursive: true });

  const mmProfile = PROJECT_PROFILES.mechanomancer;

  return {
    settings: {
      executionMode: 'auto', // 'auto' | 'live_only' | 'demo_only'
      defaultWorkspaceRoot: DEFAULT_WORKSPACE_DIR,
      customCliPaths: { gpt: '', gemini: '', muse: '' }
    },
    usageEvents: [],
    agents: BASE_AGENTS.map((a) => ({ ...a })),
    rooms: [
      {
        id: mmRoomId,
        name: '#ep01-신작-쇼츠-기획회의',
        topic: mmProfile.defaultTopic,
        profileId: 'mechanomancer',
        workspaceDir: mmWorkspace,
        systemBrief: mmProfile.systemBrief,
        agentOverrides: cloneRoles('mechanomancer'),
        createdAt: new Date().toISOString(),
        messages: [
          {
            id: makeId('msg'),
            role: 'system',
            senderName: 'AI Collaboration Studio',
            timestamp: new Date().toISOString(),
            content:
              '단톡방이 개설되었습니다. 좌측 **[+ 새 프로젝트 방]**으로 여러 프로젝트를 동시에 운영하고, 좌측 각 AI 카드와 **[구독 토큰 & 한도 현황]**에서 AI별 토큰·구독 사용량을 실시간으로 확인하세요!'
          }
        ]
      }
    ],
    tasks: mmProfile.taskTemplates.map((tpl, idx) => ({
      id: `task_seed_${idx + 1}`,
      roomId: mmRoomId,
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

function migrateLoadedState(parsed) {
  if (!parsed.settings) parsed.settings = {};
  if (!Array.isArray(parsed.usageEvents)) parsed.usageEvents = [];
  if (!parsed.settings.defaultWorkspaceRoot) {
    parsed.settings.defaultWorkspaceRoot = parsed.settings.workspaceDir || DEFAULT_WORKSPACE_DIR;
  }
  if (!parsed.settings.customCliPaths) {
    parsed.settings.customCliPaths = { gpt: '', gemini: '', muse: '' };
  }

  for (const room of parsed.rooms) {
    if (!room.profileId) room.profileId = 'mechanomancer';
    const prof = PROJECT_PROFILES[room.profileId] || PROJECT_PROFILES.general;
    if (!room.workspaceDir) {
      room.workspaceDir =
        parsed.settings.workspaceDir || path.join(DEFAULT_WORKSPACE_DIR, slugifyFolder(room.name));
    }
    if (typeof room.systemBrief !== 'string') {
      room.systemBrief = parsed.settings.systemBrief || prof.systemBrief || MECHANOMANCER_SYSTEM_BRIEF;
    }
    if (!room.agentOverrides) {
      room.agentOverrides = cloneRoles(room.profileId);
    }
  }
  return parsed;
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (parsed && Array.isArray(parsed.rooms) && Array.isArray(parsed.agents)) {
        return migrateLoadedState(parsed);
      }
    }
  } catch (_) {}
  const initial = createInitialState();
  saveState(initial);
  return initial;
}

function saveState(nextState) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(nextState, null, 2), 'utf8');
}

let state = loadState();

function getRoomById(roomId) {
  return state.rooms.find((r) => r.id === roomId) || state.rooms[0] || null;
}

function getRoomWorkspaceDir(room) {
  const dir =
    (room && room.workspaceDir) ||
    state.settings.defaultWorkspaceRoot ||
    DEFAULT_WORKSPACE_DIR;
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getEffectiveAgentsForRoom(room) {
  const profileId = (room && room.profileId) || 'mechanomancer';
  const built = buildRoomAgents(profileId, room && room.agentOverrides);
  return built.map((agent) => {
    const globalState = state.agents.find((a) => a.id === agent.id);
    return {
      ...agent,
      enabled: globalState ? Boolean(globalState.enabled) : true
    };
  });
}

function safeResolveRoomFile(room, relPath) {
  const ws = path.resolve(getRoomWorkspaceDir(room));
  const cleaned = (relPath || 'output.md').replace(/^[/\\]+/, '');
  const resolved = path.resolve(ws, cleaned);
  if (resolved !== ws && !resolved.startsWith(ws + path.sep)) {
    throw new Error('프로젝트 작업 폴더 바깥 경로에는 접근할 수 없습니다.');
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

function buildConversationPrompt({ room, roomAgents, agent, userMessage, round, totalRounds }) {
  const activeRoster = roomAgents
    .filter((a) => a.enabled)
    .map((a) => `- ${a.name} (${a.handle}): ${a.badge}`)
    .join('\n');

  const historyLines = room.messages
    .slice(-14)
    .map((m) => {
      const tag = m.role === 'user' ? '[사용자(리더)]' : m.role === 'agent' ? `[${m.senderName}]` : '[시스템]';
      return `${tag}: ${m.content}`;
    })
    .join('\n\n');

  let roundDirective =
    '단톡방 팀원으로서 사용자의 요청과 앞선 대화 흐름을 읽고 당신의 전문 영역에서 핵심만 명확하게 한국어로 답변하세요 (코드나 영어 대본/용어는 원문 유지).';

  if (totalRounds > 1 && round === 1) {
    roundDirective =
      '현재 [1라운드: 각자 제안 및 초기 설계]입니다. 당신의 전문 역할 관점에서 구체적인 아이디어/아키텍처/설계안을 제시하고, 다른 AI 멤버들에게 확인받고 싶은 쟁점을 1가지 던지세요.';
  } else if (totalRounds > 1 && round > 1) {
    roundDirective = `현재 [${round}라운드: 교차 토론 및 최종 합의]입니다. 바로 앞선 다른 AI 멤버들의 발언을 실제로 언급(@멘션)하며 장점과 허점/리스크를 비평·보완하고, 팀 전체가 바로 작업에 착수할 수 있는 단일 합의안과 파일별 역할 분담으로 정리하세요.`;
  }

  const charterBlock = (room.systemBrief || '').trim()
    ? `${room.systemBrief.trim()}\n\n`
    : '';

  return `${charterBlock}[현재 프로젝트 단톡방 정보]
- 단톡방: ${room.name} (${room.topic || ''})
- 연결된 로컬 작업 폴더: ${getRoomWorkspaceDir(room)}

[현재 단톡방 참여 AI 팀원]
${activeRoster}

[당신의 정체성 및 담당 역할]
이름: ${agent.name} (${agent.handle})
전문 분야: ${agent.badge}
세부 지침: ${agent.rolePrompt}

[단톡방 최근 대화 내역]
${historyLines}

[이번 차례 발언 지침]
- 사용자의 최근 안건: "${userMessage}"
- ${roundDirective}
- 불필요한 인사말은 줄이고 실제 프로젝트 회의처럼 밀도 있게 발언하세요.`;
}

function extractCodeFenceOrBody(rawText, targetFile) {
  const text = (rawText || '').trim();
  if (!text) return '';
  const ext = path.extname(targetFile || '').toLowerCase();

  const fenceRegex = /```(?:[a-zA-Z0-9_+-]*)\r?\n([\s\S]*?)```/g;
  const blocks = [];
  let match;
  while ((match = fenceRegex.exec(text)) !== null) {
    blocks.push(match[1].trim());
  }

  if (ext !== '.md' && blocks.length > 0) {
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
      } catch (_) {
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
  if (mode === 'live_only') return true;
  return Boolean(info && info.installed && info.binaryPath);
}

function recordTurnUsage({ agentId, roomId, kind, source, usage }) {
  if (!usage) return;
  if (!Array.isArray(state.usageEvents)) state.usageEvents = [];
  state.usageEvents.push({
    id: makeId('use'),
    timestamp: new Date().toISOString(),
    agentId,
    roomId,
    kind, // 'chat' | 'task'
    source, // 'live-cli' | 'preview-sim'
    inputTokens: Number(usage.inputTokens || 0),
    outputTokens: Number(usage.outputTokens || 0),
    reasoningTokens: Number(usage.reasoningTokens || 0),
    cachedTokens: Number(usage.cachedTokens || 0),
    totalTokens: Number(usage.totalTokens || 0),
    estimated: Boolean(usage.estimated)
  });
  if (state.usageEvents.length > 2000) {
    state.usageEvents = state.usageEvents.slice(-2000);
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;

    // 1. CLI Status
    if (req.method === 'GET' && pathname === '/api/status') {
      const detection = detectAllClis(state.settings.customCliPaths);
      const activeRoom = getRoomById(parsedUrl.searchParams.get('roomId'));
      return sendJson(res, 200, {
        ...detection,
        executionMode: state.settings.executionMode,
        workspaceDir: getRoomWorkspaceDir(activeRoom)
      });
    }

    // 1b. Live Subscription Quota & Token Usage Ledger
    if (req.method === 'GET' && pathname === '/api/usage') {
      const detection = detectAllClis(state.settings.customCliPaths);
      const usageSummary = summarizeLedgerEvents(state.usageEvents);
      const quotas = await fetchSubscriptionQuotas(detection, usageSummary);
      return sendJson(res, 200, {
        usageSummary,
        quotas,
        recentEvents: (state.usageEvents || []).slice(-25).reverse()
      });
    }

    if (req.method === 'POST' && pathname === '/api/usage/reset') {
      state.usageEvents = [];
      saveState(state);
      const detection = detectAllClis(state.settings.customCliPaths);
      const usageSummary = summarizeLedgerEvents(state.usageEvents);
      const quotas = await fetchSubscriptionQuotas(detection, usageSummary);
      return sendJson(res, 200, { usageSummary, quotas, recentEvents: [] });
    }

    // 2. Full Studio Bootstrap
    if (req.method === 'GET' && pathname === '/api/bootstrap') {
      const detection = detectAllClis(state.settings.customCliPaths);
      const firstRoom = state.rooms[0];
      const files = firstRoom ? listWorkspaceFiles(getRoomWorkspaceDir(firstRoom)) : [];
      const usageSummary = summarizeLedgerEvents(state.usageEvents);
      const quotas = await fetchSubscriptionQuotas(detection, usageSummary);
      return sendJson(res, 200, {
        settings: state.settings,
        cliStatus: detection,
        projectProfiles: PROJECT_PROFILES,
        agents: state.agents,
        rooms: state.rooms,
        tasks: state.tasks,
        files,
        usageSummary,
        quotas
      });
    }

    // 3. Create Multi-Project Room
    if (req.method === 'POST' && pathname === '/api/rooms') {
      const body = await readJsonBody(req);
      const profileId = PROJECT_PROFILES[body.profileId] ? body.profileId : 'general';
      const profile = PROJECT_PROFILES[profileId];

      const rawName = (body.name || '새-프로젝트').trim();
      const name = rawName.startsWith('#') ? rawName : `#${rawName}`;

      const customWs = typeof body.workspaceDir === 'string' ? body.workspaceDir.trim() : '';
      const resolvedWs = customWs
        ? path.resolve(customWs)
        : path.join(state.settings.defaultWorkspaceRoot || DEFAULT_WORKSPACE_DIR, slugifyFolder(name));
      fs.mkdirSync(resolvedWs, { recursive: true });

      const room = {
        id: makeId('room'),
        name,
        topic: (body.topic || profile.defaultTopic).trim(),
        profileId,
        workspaceDir: resolvedWs,
        systemBrief: typeof body.systemBrief === 'string' ? body.systemBrief : profile.systemBrief,
        agentOverrides: cloneRoles(profileId),
        createdAt: new Date().toISOString(),
        messages: [
          {
            id: makeId('msg'),
            role: 'system',
            senderName: 'AI Collaboration Studio',
            timestamp: new Date().toISOString(),
            content: `**${name}** (${profile.label}) 단톡방이 열렸습니다.\n작업 폴더: \`${resolvedWs}\`\n상단 프리셋 버튼을 누르거나 자유롭게 프로젝트 안건을 던져 보세요!`
          }
        ]
      };
      state.rooms.unshift(room);

      if (body.seedTasks !== false && Array.isArray(profile.taskTemplates)) {
        profile.taskTemplates.forEach((tpl) => {
          state.tasks.push({
            id: makeId('task'),
            roomId: room.id,
            title: tpl.title,
            assignee: tpl.assignee,
            targetFile: tpl.targetFile,
            instruction: tpl.instruction,
            status: 'pending',
            executionSource: null,
            resultSummary: '',
            updatedAt: new Date().toISOString()
          });
        });
      }

      saveState(state);
      return sendJson(res, 201, {
        room,
        tasks: state.tasks,
        files: listWorkspaceFiles(resolvedWs)
      });
    }

    // 4. Update Room Configuration
    if (req.method === 'POST' && pathname.match(/^\/api\/rooms\/[^/]+\/config$/)) {
      const roomId = pathname.split('/')[3];
      const room = state.rooms.find((r) => r.id === roomId);
      if (!room) return sendJson(res, 404, { error: '단톡방을 찾을 수 없습니다.' });

      const body = await readJsonBody(req);
      if (typeof body.name === 'string' && body.name.trim()) {
        const raw = body.name.trim();
        room.name = raw.startsWith('#') ? raw : `#${raw}`;
      }
      if (typeof body.topic === 'string') {
        room.topic = body.topic.trim();
      }
      if (typeof body.profileId === 'string' && PROJECT_PROFILES[body.profileId]) {
        room.profileId = body.profileId;
      }
      if (typeof body.workspaceDir === 'string' && body.workspaceDir.trim()) {
        const targetWs = path.resolve(body.workspaceDir.trim());
        fs.mkdirSync(targetWs, { recursive: true });
        room.workspaceDir = targetWs;
      }
      if (typeof body.systemBrief === 'string') {
        room.systemBrief = body.systemBrief;
      }
      if (body.agentOverrides && typeof body.agentOverrides === 'object') {
        room.agentOverrides = body.agentOverrides;
      }

      if (body.resetTasksToProfile && PROJECT_PROFILES[room.profileId]) {
        state.tasks = state.tasks.filter((t) => t.roomId !== room.id);
        PROJECT_PROFILES[room.profileId].taskTemplates.forEach((tpl) => {
          state.tasks.push({
            id: makeId('task'),
            roomId: room.id,
            title: tpl.title,
            assignee: tpl.assignee,
            targetFile: tpl.targetFile,
            instruction: tpl.instruction,
            status: 'pending',
            executionSource: null,
            resultSummary: '',
            updatedAt: new Date().toISOString()
          });
        });
      }

      saveState(state);
      return sendJson(res, 200, {
        room,
        tasks: state.tasks,
        files: listWorkspaceFiles(getRoomWorkspaceDir(room))
      });
    }

    // 5. Delete Room
    if (req.method === 'DELETE' && pathname.match(/^\/api\/rooms\/[^/]+$/)) {
      const roomId = pathname.split('/')[3];
      if (state.rooms.length <= 1) {
        return sendJson(res, 400, { error: '최소 1개의 프로젝트 단톡방은 유지되어야 합니다.' });
      }
      state.rooms = state.rooms.filter((r) => r.id !== roomId);
      state.tasks = state.tasks.filter((t) => t.roomId !== roomId);
      saveState(state);
      const nextRoom = state.rooms[0];
      return sendJson(res, 200, {
        rooms: state.rooms,
        tasks: state.tasks,
        activeRoomId: nextRoom.id,
        files: listWorkspaceFiles(getRoomWorkspaceDir(nextRoom))
      });
    }

    // 6. Clear Room Messages
    if (req.method === 'POST' && pathname.match(/^\/api\/rooms\/[^/]+\/clear$/)) {
      const roomId = pathname.split('/')[3];
      const room = state.rooms.find((r) => r.id === roomId);
      if (!room) return sendJson(res, 404, { error: '단톡방을 찾을 수 없습니다.' });
      room.messages = [
        {
          id: makeId('msg'),
          role: 'system',
          senderName: 'AI Collaboration Studio',
          timestamp: new Date().toISOString(),
          content: '대화 내역을 초기화했습니다. 새로운 안건으로 회의를 시작하세요.'
        }
      ];
      saveState(state);
      return sendJson(res, 200, { room });
    }

    // 7. Stream Group Chat / Multi-Round Debate via SSE
    if (req.method === 'POST' && pathname === '/api/chat/stream') {
      const body = await readJsonBody(req);
      const room = getRoomById(body.roomId);
      if (!room) return sendJson(res, 404, { error: '단톡방이 없습니다.' });

      const content = (body.message || '').trim();
      if (!content) return sendJson(res, 400, { error: '메시지를 입력하세요.' });

      const mode = body.mode || 'roundtable';
      const totalRounds = mode === 'debate' ? Math.min(Math.max(Number(body.rounds) || 2, 1), 3) : 1;

      const userMsg = {
        id: makeId('msg'),
        role: 'user',
        senderName: '나 (프로젝트 리더)',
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

      const roomAgents = getEffectiveAgentsForRoom(room);
      const activeAgents = roomAgents.filter((a) => a.enabled);
      const participants = parseTargetAgents(content, activeAgents);
      const cliDetection = detectAllClis(state.settings.customCliPaths);
      const workspaceDir = getRoomWorkspaceDir(room);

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
          let turnUsage = null;
          let sourceTag = useLive ? 'live-cli' : 'preview-sim';
          const prompt = buildConversationPrompt({
            room,
            roomAgents,
            agent,
            userMessage: content,
            round,
            totalRounds
          });

          try {
            if (useLive) {
              const cliRes = await invokeAgentCli({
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
              replyText = cliRes.text;
              turnUsage = cliRes.usage;
            } else {
              await new Promise((r) => setTimeout(r, 360));
              const recentTranscript = room.messages
                .slice(-4)
                .map((m) => m.content)
                .join('\n');
              replyText = simulateChatReply({
                profileId: room.profileId,
                agent,
                userMessage: content,
                round,
                totalRounds,
                recentTranscript
              });
              turnUsage = estimateTokensFromText(prompt, replyText);
            }
          } catch (err) {
            sourceTag = 'error';
            replyText = `⚠️ **${agent.name} CLI 호출 오류**: ${err.message}\n\n좌측 하단 **[Windows 구독 CLI 연결 가이드]**에서 설치 및 로그인(\`${
              cliDetection.clis[agent.id]?.loginCmdWin || agent.id
            }\`) 상태를 확인해 주세요.`;
          }

          if (turnUsage && sourceTag !== 'error') {
            recordTurnUsage({
              agentId: agent.id,
              roomId: room.id,
              kind: 'chat',
              source: sourceTag,
              usage: turnUsage
            });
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
            usage: turnUsage,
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
        const usageSummary = summarizeLedgerEvents(state.usageEvents);
        const quotas = await fetchSubscriptionQuotas(cliDetection, usageSummary);
        sendEvent('stream_complete', { roomId: room.id, usageSummary, quotas });
        res.end();
      }
      return;
    }

    // 8. Create Delegated Task
    if (req.method === 'POST' && pathname === '/api/tasks') {
      const body = await readJsonBody(req);
      if (!body.title || !body.assignee) {
        return sendJson(res, 400, { error: '업무 제목과 담당 AI를 선택하세요.' });
      }
      const room = getRoomById(body.roomId);
      const task = {
        id: makeId('task'),
        roomId: room ? room.id : null,
        title: body.title.trim(),
        assignee: body.assignee,
        targetFile: (body.targetFile || `output_${Date.now()}.md`).trim(),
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

    // 9. Delete Task
    if (req.method === 'DELETE' && pathname.match(/^\/api\/tasks\/[^/]+$/)) {
      const taskId = pathname.split('/')[3];
      state.tasks = state.tasks.filter((t) => t.id !== taskId);
      saveState(state);
      return sendJson(res, 200, { ok: true });
    }

    // 10. Run Delegated Task inside the Room's Dedicated Workspace Folder
    if (req.method === 'POST' && pathname.match(/^\/api\/tasks\/[^/]+\/run$/)) {
      const taskId = pathname.split('/')[3];
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return sendJson(res, 404, { error: '업무를 찾을 수 없습니다.' });

      const room = getRoomById(task.roomId);
      const roomAgents = getEffectiveAgentsForRoom(room);
      const agent = roomAgents.find((a) => a.id === task.assignee) || roomAgents[0];

      const { ws, resolved, relative } = safeResolveRoomFile(room, task.targetFile);
      task.targetFile = relative;
      task.status = 'running';
      task.updatedAt = new Date().toISOString();
      saveState(state);

      const cliDetection = detectAllClis(state.settings.customCliPaths);
      const useLive = shouldUseLiveCli(agent.id, cliDetection);

      try {
        fs.mkdirSync(path.dirname(resolved), { recursive: true });
        let summaryText = '';
        let turnUsage = null;

        const roomContext = room
          ? room.messages
              .slice(-10)
              .map((m) => `[${m.senderName}]: ${m.content}`)
              .join('\n\n')
          : '';

        const charterBlock = (room && room.systemBrief ? room.systemBrief.trim() : '') + '\n\n';
        const taskPrompt = `${charterBlock}[당신의 역할]
${agent.name} (${agent.badge}) — ${agent.rolePrompt}

[단톡방 최근 합의 맥락]
${roomContext}

[위임받은 실제 파일 제작 업무]
- 프로젝트 폴더: ${ws}
- 업무명: ${task.title}
- 저장할 상대 파일 경로: ${relative}
- 세부 지시사항: ${task.instruction}

작업 폴더 내 "${relative}" 파일을 직접 생성·저장하고, 응답에도 파일의 완성된 전체 내용을 코드블록으로 함께 출력한 뒤 마지막에 2문장으로 작업 요약을 적어 주세요.`;

        if (useLive) {
          const beforeMtime = fs.existsSync(resolved) ? fs.statSync(resolved).mtimeMs : 0;
          const cliRes = await invokeAgentCli({
            agentId: agent.id,
            cliInfo: cliDetection.clis[agent.id],
            prompt: taskPrompt,
            workspaceDir: ws,
            allowWrite: true
          });

          const cliOutput = cliRes.text;
          turnUsage = cliRes.usage;

          const afterExists = fs.existsSync(resolved);
          const afterMtime = afterExists ? fs.statSync(resolved).mtimeMs : 0;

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
          await new Promise((r) => setTimeout(r, 460));
          const simulated = simulateTaskArtifact({
            profileId: room ? room.profileId : 'mechanomancer',
            task,
            agent
          });
          fs.writeFileSync(resolved, simulated.fileContent, 'utf8');
          turnUsage = estimateTokensFromText(taskPrompt, simulated.fileContent);
          task.executionSource = 'preview-sim';
          summaryText = simulated.summary;
          task.resultSummary = simulated.summary;
        }

        if (turnUsage) {
          recordTurnUsage({
            agentId: agent.id,
            roomId: room ? room.id : null,
            kind: 'task',
            source: task.executionSource,
            usage: turnUsage
          });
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
            usage: turnUsage,
            timestamp: new Date().toISOString(),
            content: `✅ **[위임 업무 완료: ${task.title}]**\n\n${summaryText}\n우측 **[산출물 파일]** 탭에서 \`${relative}\` 내용을 바로 확인하실 수 있습니다.`
          });
        }

        saveState(state);
        const usageSummary = summarizeLedgerEvents(state.usageEvents);
        const quotas = await fetchSubscriptionQuotas(cliDetection, usageSummary);
        return sendJson(res, 200, {
          task,
          files: listWorkspaceFiles(ws),
          room,
          usageSummary,
          quotas
        });
      } catch (err) {
        task.status = 'failed';
        task.resultSummary = err.message;
        task.updatedAt = new Date().toISOString();
        saveState(state);
        return sendJson(res, 500, { error: err.message, task });
      }
    }

    // 11. List & Read Room-Scoped Workspace Files
    if (req.method === 'GET' && pathname === '/api/files') {
      const room = getRoomById(parsedUrl.searchParams.get('roomId'));
      const ws = getRoomWorkspaceDir(room);
      return sendJson(res, 200, {
        roomId: room ? room.id : null,
        workspaceDir: ws,
        files: listWorkspaceFiles(ws)
      });
    }

    if (req.method === 'GET' && pathname === '/api/files/content') {
      const room = getRoomById(parsedUrl.searchParams.get('roomId'));
      const rel = parsedUrl.searchParams.get('path');
      if (!rel) return sendJson(res, 400, { error: '파일 경로가 필요합니다.' });
      const { resolved, relative } = safeResolveRoomFile(room, rel);
      if (!fs.existsSync(resolved)) {
        return sendJson(res, 404, { error: '파일이 존재하지 않습니다.' });
      }
      const content = fs.readFileSync(resolved, 'utf8');
      return sendJson(res, 200, { path: relative, content });
    }

    // 12. Global Engine Settings (Execution mode, agent enable/disable, custom CLI binary paths)
    if (req.method === 'POST' && pathname === '/api/settings') {
      const body = await readJsonBody(req);
      if (body.executionMode) {
        state.settings.executionMode = body.executionMode;
      }
      if (body.customCliPaths && typeof body.customCliPaths === 'object') {
        state.settings.customCliPaths = {
          ...state.settings.customCliPaths,
          ...body.customCliPaths
        };
      }
      if (Array.isArray(body.agents)) {
        state.agents = state.agents.map((base) => {
          const incoming = body.agents.find((a) => a.id === base.id);
          return incoming ? { ...base, enabled: Boolean(incoming.enabled) } : base;
        });
      }
      saveState(state);
      return sendJson(res, 200, {
        settings: state.settings,
        agents: state.agents,
        cliStatus: detectAllClis(state.settings.customCliPaths)
      });
    }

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
  console.log(`  Multi-Project AI Studio (구독형 AI 단톡방 & 업무 분담)`);
  console.log(`  Local URL : http://localhost:${PORT}`);
  console.log(`  Workspace : ${DEFAULT_WORKSPACE_DIR}`);
  console.log(`========================================================\n`);
});
