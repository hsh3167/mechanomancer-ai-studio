'use strict';

const store = {
  settings: {},
  cliStatus: { clis: {} },
  projectProfiles: {},
  agents: [],
  rooms: [],
  activeRoomId: null,
  tasks: [],
  files: [],
  usageSummary: {},
  quotas: {},
  selectedFilePath: null,
  selectedFileContent: '',
  chatMode: 'debate',
  isStreaming: false
};

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(raw) {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTokensCompact(n) {
  const num = Number(n || 0);
  if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
  if (num >= 10000) return `${(num / 1000).toFixed(1)}k`;
  return num.toLocaleString('ko-KR');
}

function formatResetTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('ko-KR', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (_) {
    return '';
  }
}

function renderMarkdown(text) {
  if (!text) return '';
  const codeBlocks = [];
  let working = String(text).replace(/```([a-zA-Z0-9_+-]*)\r?\n([\s\S]*?)```/g, (_, lang, code) => {
    const token = `@@CODEBLOCK_${codeBlocks.length}@@`;
    codeBlocks.push(`<pre><code data-lang="${escapeHtml(lang)}">${escapeHtml(code.trimEnd())}</code></pre>`);
    return token;
  });

  working = escapeHtml(working);
  working = working.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  working = working.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  const lines = working.split(/\r?\n/);
  const htmlParts = [];
  let inList = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^@@CODEBLOCK_\d+@@$/.test(trimmed)) {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      htmlParts.push(trimmed);
      continue;
    }

    const bulletMatch = line.match(/^\s*[-*•]\s+(.+)$/);
    const numMatch = line.match(/^\s*\d+\.\s+(.+)$/);
    if (bulletMatch || numMatch) {
      if (!inList) {
        htmlParts.push('<ul>');
        inList = true;
      }
      htmlParts.push(`<li>${(bulletMatch || numMatch)[1]}</li>`);
    } else {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      if (trimmed !== '') {
        htmlParts.push(`<p>${line}</p>`);
      }
    }
  }
  if (inList) htmlParts.push('</ul>');

  let joined = htmlParts.join('\n');
  codeBlocks.forEach((blockHtml, idx) => {
    joined = joined.replace(`@@CODEBLOCK_${idx}@@`, blockHtml);
  });
  return joined;
}

function formatTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  } catch (_) {
    return '';
  }
}

function getActiveRoom() {
  return store.rooms.find((r) => r.id === store.activeRoomId) || store.rooms[0] || null;
}

function getActiveProfile() {
  const room = getActiveRoom();
  const pid = (room && room.profileId) || 'mechanomancer';
  return store.projectProfiles[pid] || Object.values(store.projectProfiles)[0] || null;
}

function getEffectiveRoomAgents(room = getActiveRoom()) {
  const pid = (room && room.profileId) || 'mechanomancer';
  const prof = store.projectProfiles[pid] || {};
  const overrides = (room && room.agentOverrides) || {};
  return store.agents.map((base) => {
    const profRole = (prof.roles && prof.roles[base.id]) || {};
    const ov = overrides[base.id] || {};
    return {
      ...base,
      badge: ov.badge || profRole.badge || 'AI Specialist',
      rolePrompt: ov.rolePrompt || profRole.rolePrompt || ''
    };
  });
}

function getAgentMeta(agentId) {
  return (
    getEffectiveRoomAgents().find((a) => a.id === agentId) || {
      id: agentId,
      name: agentId,
      handle: `@${agentId}`,
      color: '#191c1e',
      softBg: '#ebe8df',
      badge: 'AI Agent'
    }
  );
}

function getActiveRoomTasks() {
  const room = getActiveRoom();
  if (!room) return [];
  return store.tasks.filter((t) => !t.roomId || t.roomId === room.id);
}

/* Rendering */
function populateProfileSelects() {
  const profiles = Object.values(store.projectProfiles);
  ['new-room-profile-select', 'setting-room-profile'].forEach((selectId) => {
    const sel = $(selectId);
    if (!sel) return;
    sel.innerHTML = '';
    profiles.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      sel.appendChild(opt);
    });
  });
}

function renderRooms() {
  const container = $('room-list');
  container.innerHTML = '';
  for (const room of store.rooms) {
    const prof = store.projectProfiles[room.profileId] || {};
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `room-item ${room.id === store.activeRoomId ? 'active' : ''}`;
    btn.innerHTML = `
      <div class="room-item-top">
        <div class="room-item-name">${escapeHtml(room.name)}</div>
        <span class="room-tag-pill">${escapeHtml(prof.shortTag || 'Project')}</span>
      </div>
      <div class="room-item-meta">${escapeHtml(room.topic || '')}</div>
    `;
    btn.addEventListener('click', async () => {
      if (store.isStreaming || room.id === store.activeRoomId) return;
      store.activeRoomId = room.id;
      store.selectedFilePath = null;
      store.selectedFileContent = '';
      renderAllForActiveRoom();
      await loadFilesForActiveRoom();
    });
    container.appendChild(btn);
  }
}

function renderActiveRoomHeader() {
  const room = getActiveRoom();
  if (!room) return;
  const prof = store.projectProfiles[room.profileId] || {};
  $('active-room-name').textContent = room.name;
  $('active-room-profile-badge').textContent = prof.shortTag || 'Custom Project';
  $('active-room-topic').textContent = room.topic || '';

  const eff = getEffectiveRoomAgents(room);
  eff.forEach((a) => {
    const chip = $(`chip-${a.id}`);
    if (chip) {
      const shortRole = (a.badge || '').split('·')[0].trim();
      chip.textContent = `${a.handle} (${shortRole})`;
    }
  });
}

function renderAgents() {
  const container = $('agent-list');
  container.innerHTML = '';
  const clis = (store.cliStatus && store.cliStatus.clis) || {};
  const execMode = store.settings.executionMode || 'auto';
  const roomAgents = getEffectiveRoomAgents();

  for (const agent of roomAgents) {
    const cli = clis[agent.id] || {};
    const isLive = execMode !== 'demo_only' && Boolean(cli.installed);

    const ledger = (store.usageSummary && store.usageSummary[agent.id]) || {
      today: { totalTokens: 0, turns: 0 },
      fiveHour: { totalTokens: 0, turns: 0 }
    };
    const quota = (store.quotas && store.quotas[agent.id]) || {};
    const pct = quota.fiveHourUsedPct != null ? Math.min(100, Math.max(0, Number(quota.fiveHourUsedPct))) : 0;
    const barColor = pct >= 80 ? 'var(--danger)' : agent.color;
    const leftLabel = quota.isEstimatedWindow
      ? `5h: ${formatTokensCompact(ledger.fiveHour.totalTokens)} tok`
      : `5h 한도: ${pct}%`;
    const rightLabel = `오늘 ${formatTokensCompact(ledger.today.totalTokens)} tok (${ledger.today.turns}회)`;

    const card = document.createElement('div');
    card.className = `agent-card ${agent.enabled ? '' : 'disabled'}`;
    card.innerHTML = `
      <div class="agent-card-top">
        <div class="agent-identity">
          <span class="agent-dot" style="background:${escapeHtml(agent.color)}"></span>
          <span class="agent-name">${escapeHtml(agent.name)}</span>
          <span class="agent-handle">${escapeHtml(agent.handle)}</span>
        </div>
        <label class="switch" title="단톡방 참여 켜기/끄기">
          <input type="checkbox" ${agent.enabled ? 'checked' : ''} />
          <span class="slider"></span>
        </label>
      </div>
      <div class="agent-role-badge">${escapeHtml(agent.badge)}</div>
      <div class="agent-cli-row">
        <span class="cli-pill ${isLive ? 'live' : 'sim'}">
          ${isLive ? `● 구독 CLI 연결됨 (${escapeHtml(cli.variant)})` : '○ 미리보기 (PC에서 CLI 연결)'}
        </span>
      </div>
      <div class="agent-usage-box" title="클릭하여 AI별 상세 구독 한도 및 토큰 사용량 보기">
        <div class="agent-usage-labels">
          <span>${escapeHtml(leftLabel)}</span>
          <span>${escapeHtml(rightLabel)}</span>
        </div>
        <div class="quota-track">
          <div class="quota-fill" style="width:${pct}%;background:${escapeHtml(barColor)}"></div>
        </div>
      </div>
    `;

    card.querySelector('input[type="checkbox"]').addEventListener('change', async (e) => {
      const base = store.agents.find((a) => a.id === agent.id);
      if (base) base.enabled = e.target.checked;
      renderAgents();
      await saveGlobalSettings({ agents: store.agents });
    });

    card.querySelector('.agent-usage-box').addEventListener('click', openUsageModal);

    container.appendChild(card);

    const modalBadge = $(`guide-status-${agent.id}`);
    if (modalBadge) {
      modalBadge.className = `cli-pill ${cli.installed ? 'live' : 'sim'}`;
      modalBadge.textContent = cli.installed
        ? `설치 감지됨 (${cli.variant})`
        : '본인 Windows PC에서 설치 필요';
    }
  }
}

function renderUsageDashboardCards() {
  const container = $('usage-dashboard-cards');
  if (!container) return;
  container.innerHTML = '';

  const roomAgents = getEffectiveRoomAgents();
  for (const agent of roomAgents) {
    const ledger = (store.usageSummary && store.usageSummary[agent.id]) || {
      fiveHour: { turns: 0, totalTokens: 0 },
      today: { turns: 0, inputTokens: 0, outputTokens: 0, reasoningTokens: 0, cachedTokens: 0, totalTokens: 0 },
      weekly: { turns: 0, totalTokens: 0 },
      allTime: { turns: 0, totalTokens: 0 }
    };
    const quota = (store.quotas && store.quotas[agent.id]) || {};
    const pct5h = quota.fiveHourUsedPct != null ? Math.min(100, Math.max(0, Number(quota.fiveHourUsedPct))) : 0;
    const pctWeek = quota.weeklyUsedPct != null ? Math.min(100, Math.max(0, Number(quota.weeklyUsedPct))) : 0;
    const reset5h = formatResetTime(quota.fiveHourResetAt);
    const resetWeek = formatResetTime(quota.weeklyResetAt);

    const card = document.createElement('div');
    card.className = 'usage-provider-card';
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
        <div style="display:flex;align-items:center;gap:7px">
          <span class="agent-dot" style="background:${escapeHtml(agent.color)}"></span>
          <strong style="font-size:14px">${escapeHtml(agent.name)}</strong>
        </div>
        <span class="room-tag-pill">${escapeHtml(quota.tier || agent.provider)}</span>
      </div>

      <div>
        <div class="agent-usage-labels">
          <span>5시간 구독 창 ${quota.isEstimatedWindow ? '(토큰 기준 추정)' : '사용률'}</span>
          <strong>${pct5h}%${reset5h ? ` · 리셋 ${escapeHtml(reset5h)}` : ''}</strong>
        </div>
        <div class="quota-track" style="height:7px">
          <div class="quota-fill" style="width:${pct5h}%;background:${pct5h >= 80 ? 'var(--danger)' : escapeHtml(agent.color)}"></div>
        </div>
      </div>

      <div>
        <div class="agent-usage-labels">
          <span>주간(7일) 구독 창 ${quota.isEstimatedWindow ? '(토큰 기준 추정)' : '사용률'}</span>
          <strong>${pctWeek}%${resetWeek ? ` · 리셋 ${escapeHtml(resetWeek)}` : ''}</strong>
        </div>
        <div class="quota-track" style="height:7px">
          <div class="quota-fill" style="width:${pctWeek}%;background:${pctWeek >= 80 ? 'var(--danger)' : escapeHtml(agent.color)}"></div>
        </div>
      </div>

      <div style="margin-top:2px">
        <div class="usage-stat-row">
          <span>최근 5시간 토큰</span>
          <span class="usage-stat-val">${ledger.fiveHour.totalTokens.toLocaleString('ko-KR')} tok (${ledger.fiveHour.turns}회)</span>
        </div>
        <div class="usage-stat-row">
          <span>오늘 총 토큰</span>
          <span class="usage-stat-val">${ledger.today.totalTokens.toLocaleString('ko-KR')} tok (${ledger.today.turns}회)</span>
        </div>
        <div class="usage-stat-row">
          <span style="color:var(--ink-muted)">↳ 오늘 입력 / 출력</span>
          <span class="usage-stat-val" style="font-size:11px">
            ${ledger.today.inputTokens.toLocaleString('ko-KR')} / ${ledger.today.outputTokens.toLocaleString('ko-KR')}
          </span>
        </div>
        <div class="usage-stat-row">
          <span style="color:var(--ink-muted)">↳ 추론 / 캐시 절약</span>
          <span class="usage-stat-val" style="font-size:11px">
            ${ledger.today.reasoningTokens.toLocaleString('ko-KR')} / ${ledger.today.cachedTokens.toLocaleString('ko-KR')}
          </span>
        </div>
        <div class="usage-stat-row">
          <span>최근 7일(주간) 누적</span>
          <span class="usage-stat-val">${ledger.weekly.totalTokens.toLocaleString('ko-KR')} tok</span>
        </div>
        <div class="usage-stat-row">
          <span>전체 누적 토큰</span>
          <span class="usage-stat-val">${ledger.allTime.totalTokens.toLocaleString('ko-KR')} tok</span>
        </div>
      </div>

      <div style="font-size:11px;color:var(--ink-muted);line-height:1.4">
        ${escapeHtml(quota.rawNote || '')}
      </div>
    `;
    container.appendChild(card);
  }
}

async function openUsageModal() {
  renderUsageDashboardCards();
  $('modal-usage').classList.remove('hidden');
  await refreshUsageFromServer();
}

async function refreshUsageFromServer() {
  const btn = $('btn-refresh-usage');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '조회 중...';
  }
  try {
    const res = await fetch('/api/usage');
    const data = await res.json();
    if (res.ok) {
      store.usageSummary = data.usageSummary || {};
      store.quotas = data.quotas || {};
      renderAgents();
      renderUsageDashboardCards();
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '구독 한도 실시간 새로고침';
    }
  }
}

function renderPresets() {
  const strip = $('preset-strip');
  strip.querySelectorAll('.preset-chip').forEach((n) => n.remove());
  const prof = getActiveProfile();
  const list = (prof && prof.quickPrompts) || [];

  for (const preset of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-chip';
    btn.textContent = preset.label;
    btn.addEventListener('click', () => {
      if (store.isStreaming) return;
      setChatMode(preset.mode || 'debate');
      $('chat-input').value = preset.prompt;
      $('chat-input').focus();
    });
    strip.appendChild(btn);
  }
}

function renderGuideTab() {
  const room = getActiveRoom();
  if (!room) return;
  const isMechanomancer = room.profileId === 'mechanomancer';

  $('guide-tab-label').textContent = isMechanomancer ? '1080×1920 규격' : '프로젝트 헌장';
  $('guide-mechanomancer-view').style.display = isMechanomancer ? 'flex' : 'none';
  $('guide-general-view').style.display = isMechanomancer ? 'none' : 'flex';

  if (!isMechanomancer) {
    $('guide-ws-box').textContent = `작업 폴더: ${room.workspaceDir || './workspace'}`;
    $('guide-charter-text').textContent =
      (room.systemBrief || '').trim() || '(자유 프로젝트 모드 — 특정 제약 없이 유연하게 협업합니다)';
    const box = $('guide-roles-summary');
    box.innerHTML = '';
    getEffectiveRoomAgents(room).forEach((a) => {
      const div = document.createElement('div');
      div.className = 'role-edit-card';
      div.innerHTML = `
        <div style="font-size:12.5px;font-weight:700;color:${escapeHtml(a.color)}">
          ● ${escapeHtml(a.name)} (${escapeHtml(a.handle)}) — ${escapeHtml(a.badge)}
        </div>
        <div style="font-size:11.5px;color:var(--ink-secondary)">${escapeHtml(a.rolePrompt)}</div>
      `;
      box.appendChild(div);
    });
  }
}

function createMessageDom(msg) {
  const row = document.createElement('div');
  row.className = `msg-row ${msg.role}`;
  row.dataset.messageId = msg.id;

  if (msg.role === 'system') {
    row.innerHTML = `<div class="system-banner">${renderMarkdown(msg.content)}</div>`;
    return row;
  }

  if (msg.role === 'user') {
    row.innerHTML = `
      <div class="msg-meta">
        <span class="msg-time">${formatTime(msg.timestamp)}</span>
        <span class="msg-sender">${escapeHtml(msg.senderName || '나')}</span>
      </div>
      <div class="msg-bubble">${renderMarkdown(msg.content)}</div>
    `;
    return row;
  }

  const agentMeta = getAgentMeta(msg.agentId);
  const roundBadge = msg.round ? `<span class="msg-round-tag">Round ${msg.round}</span>` : '';
  const srcLabel =
    msg.source === 'live-cli'
      ? '<span class="msg-round-tag" style="color:var(--status-ok)">구독 CLI</span>'
      : '';

  let tokenBadge = '';
  if (msg.usage && msg.usage.totalTokens > 0) {
    const u = msg.usage;
    const tip = `입력 ${(u.inputTokens || 0).toLocaleString('ko-KR')} · 출력 ${(u.outputTokens || 0).toLocaleString('ko-KR')}${
      u.reasoningTokens ? ` · 추론 ${u.reasoningTokens.toLocaleString('ko-KR')}` : ''
    }${u.cachedTokens ? ` · 캐시 ${u.cachedTokens.toLocaleString('ko-KR')}` : ''}`;
    tokenBadge = `<span class="msg-round-tag" title="${escapeHtml(tip)}">${u.totalTokens.toLocaleString('ko-KR')} tok</span>`;
  }

  row.innerHTML = `
    <div class="msg-meta">
      <span class="agent-dot" style="background:${escapeHtml(msg.color || agentMeta.color)}"></span>
      <span class="msg-sender">${escapeHtml(msg.senderName)}</span>
      <span class="msg-role-tag" style="background:${escapeHtml(agentMeta.softBg)};color:${escapeHtml(msg.color || agentMeta.color)}">
        ${escapeHtml(msg.badge || agentMeta.badge)}
      </span>
      ${roundBadge}
      ${srcLabel}
      ${tokenBadge}
      <span class="msg-time">${formatTime(msg.timestamp)}</span>
    </div>
    <div class="msg-bubble">${renderMarkdown(msg.content)}</div>
    <div class="msg-actions">
      <button class="delegate-inline-btn" type="button">+ 이 의견으로 ${escapeHtml(msg.senderName)}에게 일 맡기기</button>
    </div>
  `;

  const delegateBtn = row.querySelector('.delegate-inline-btn');
  if (delegateBtn) {
    delegateBtn.addEventListener('click', () => openTaskFormFromMessage(msg));
  }
  return row;
}

function renderMessages() {
  const stream = $('messages-stream');
  stream.innerHTML = '';
  const room = getActiveRoom();
  if (!room) return;

  let lastRound = null;
  for (const msg of room.messages) {
    if (msg.role === 'user') lastRound = null;
    if (msg.round && msg.round !== lastRound) {
      lastRound = msg.round;
      const divider = document.createElement('div');
      divider.className = 'round-divider';
      divider.textContent =
        msg.round === 1 ? 'Round 1 · 각자 아이디어 & 초기 설계' : `Round ${msg.round} · 서로의 발언 비평 & 최종 합의`;
      stream.appendChild(divider);
    }
    stream.appendChild(createMessageDom(msg));
  }
  stream.scrollTop = stream.scrollHeight;
}

function openTaskFormFromMessage(msg) {
  switchWorkbenchTab('tasks');
  const form = $('task-create-form');
  form.classList.remove('hidden');

  const room = getActiveRoom();
  const pid = (room && room.profileId) || 'general';
  let suggestedFile = 'docs/01_output.md';
  if (pid === 'mechanomancer') {
    suggestedFile =
      msg.agentId === 'gpt'
        ? '02_mujoco_sim.xml'
        : msg.agentId === 'muse'
          ? '03_blender_scene.py'
          : '01_production_plan.md';
  } else if (pid === 'software') {
    suggestedFile =
      msg.agentId === 'gpt'
        ? 'src/core_module.js'
        : msg.agentId === 'muse'
          ? 'src/ui_view.html'
          : 'docs/architecture.md';
  } else if (pid === 'robotics') {
    suggestedFile =
      msg.agentId === 'gpt'
        ? 'sim/kinematics_calc.py'
        : msg.agentId === 'muse'
          ? 'viz/digital_twin.html'
          : 'specs/system_spec.md';
  }

  $('task-assignee-select').value = msg.agentId || 'gemini';
  $('task-title-input').value = `${msg.senderName} 제안 기반 파일 제작`;
  $('task-file-input').value = suggestedFile;
  $('task-instruction-input').value = `다음 단톡방 발언을 실제 활용 가능한 완성 파일로 작성해 저장해 주세요:\n\n${(
    msg.content || ''
  ).slice(0, 600)}`;
  $('task-title-input').focus();
}

function renderTasks() {
  const roomTasks = getActiveRoomTasks();
  $('task-count').textContent = String(roomTasks.length);
  const container = $('task-cards');
  container.innerHTML = '';

  if (roomTasks.length === 0) {
    container.innerHTML =
      '<p style="font-size:12.5px;color:var(--ink-muted)">이 프로젝트 방에 등록된 업무가 없습니다. [+ 새 업무]나 채팅 말풍선의 [+ 일 맡기기]를 눌러 추가하세요.</p>';
    return;
  }

  const statusLabels = {
    pending: '대기 중',
    running: '작업 중...',
    done: '파일 생성 완료',
    failed: '오류'
  };

  for (const task of roomTasks) {
    const agent = getAgentMeta(task.assignee);
    const card = document.createElement('div');
    card.className = 'task-card';
    card.innerHTML = `
      <div class="task-card-header">
        <div class="task-title">${escapeHtml(task.title)}</div>
        <span class="task-status-badge ${escapeHtml(task.status)}">
          ${escapeHtml(statusLabels[task.status] || task.status)}
        </span>
      </div>
      <div class="task-meta-row">
        <span style="font-weight:700;color:${escapeHtml(agent.color)}">
          ● ${escapeHtml(agent.name)} (${escapeHtml(agent.handle)})
        </span>
        <span class="task-file-path" title="${escapeHtml(task.targetFile)}">${escapeHtml(task.targetFile)}</span>
      </div>
      <div class="task-desc">${escapeHtml(task.instruction)}</div>
      <div class="task-footer-btns">
        <button class="run-task-btn" type="button" ${task.status === 'running' ? 'disabled' : ''}>
          ${task.status === 'running' ? 'AI가 파일 작성 중...' : task.status === 'done' ? '다시 실행하여 갱신' : '실행하여 파일 생성'}
        </button>
        ${
          task.status === 'done'
            ? '<button class="ghost-btn btn-view-output" type="button">파일 보기</button>'
            : ''
        }
        <button class="ghost-btn btn-del-task" type="button" title="업무 삭제">삭제</button>
      </div>
    `;

    card.querySelector('.run-task-btn').addEventListener('click', () => runSingleTask(task.id));
    const viewBtn = card.querySelector('.btn-view-output');
    if (viewBtn) {
      viewBtn.addEventListener('click', async () => {
        switchWorkbenchTab('files');
        await selectAndLoadFile(task.targetFile);
      });
    }
    card.querySelector('.btn-del-task').addEventListener('click', () => deleteTask(task.id));
    container.appendChild(card);
  }
}

function renderFiles() {
  const room = getActiveRoom();
  $('file-count').textContent = String(store.files.length);
  $('workspace-dir-label').textContent = `이 방의 작업 폴더: ${(room && room.workspaceDir) || './workspace'}`;

  const list = $('file-list');
  list.innerHTML = '';

  if (store.files.length === 0) {
    list.innerHTML =
      '<p style="font-size:12px;color:var(--ink-muted)">아직 생성된 파일이 없습니다. [업무 분담] 탭에서 [전체 실행]을 눌러 보세요!</p>';
    $('preview-file-name').textContent = '파일을 선택하거나 업무를 실행하세요';
    $('preview-file-body').textContent =
      '이 프로젝트 단톡방에서 AI에게 일을 맡기고 [실행]을 누르면 지정된 로컬 폴더에 파일이 생성됩니다.';
    return;
  }

  for (const f of store.files) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `file-item ${f.path === store.selectedFilePath ? 'active' : ''}`;
    const kb = Math.max(1, Math.round((f.size || 0) / 1024));
    btn.innerHTML = `
      <span class="file-item-name">${escapeHtml(f.path)}</span>
      <span style="font-size:11px;color:var(--ink-muted);white-space:nowrap">${kb} KB</span>
    `;
    btn.addEventListener('click', () => selectAndLoadFile(f.path));
    list.appendChild(btn);
  }
}

function renderAllForActiveRoom() {
  renderRooms();
  renderActiveRoomHeader();
  renderAgents();
  renderPresets();
  renderMessages();
  renderTasks();
  renderFiles();
  renderGuideTab();
}

async function loadFilesForActiveRoom() {
  const room = getActiveRoom();
  if (!room) return;
  const res = await fetch(`/api/files?roomId=${encodeURIComponent(room.id)}`);
  const data = await res.json();
  if (res.ok) {
    store.files = data.files || [];
    renderFiles();
    if (store.files.length > 0) {
      await selectAndLoadFile(store.files[0].path);
    }
  }
}

async function selectAndLoadFile(relPath) {
  const room = getActiveRoom();
  if (!room) return;
  try {
    const res = await fetch(
      `/api/files/content?roomId=${encodeURIComponent(room.id)}&path=${encodeURIComponent(relPath)}`
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '파일 읽기 실패');
    store.selectedFilePath = data.path;
    store.selectedFileContent = data.content;
    $('preview-file-name').textContent = data.path;
    $('preview-file-body').textContent = data.content;
    renderFiles();
  } catch (err) {
    $('preview-file-name').textContent = '파일 열기 오류';
    $('preview-file-body').textContent = err.message;
  }
}

/* Room Settings Modal Helpers */
function renderRoleEditorsInModal(rolesObj) {
  const box = $('setting-agent-roles-box');
  box.innerHTML = '';
  store.agents.forEach((base) => {
    const r = (rolesObj && rolesObj[base.id]) || { badge: '', rolePrompt: '' };
    const card = document.createElement('div');
    card.className = 'role-edit-card';
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <strong style="font-size:12.5px;color:${escapeHtml(base.color)}">● ${escapeHtml(base.name)} (${escapeHtml(base.handle)})</strong>
        <input
          type="text"
          class="text-input"
          style="max-width:68%"
          data-role-badge="${escapeHtml(base.id)}"
          value="${escapeHtml(r.badge || '')}"
          placeholder="역할 요약 배지"
        />
      </div>
      <textarea
        class="area-input"
        rows="2"
        data-role-prompt="${escapeHtml(base.id)}"
        placeholder="이 프로젝트에서 맡을 세부 지침"
      >${escapeHtml(r.rolePrompt || '')}</textarea>
    `;
    box.appendChild(card);
  });
}

function openRoomSettingsModal() {
  const room = getActiveRoom();
  if (!room) return;
  $('setting-room-profile').value = room.profileId || 'general';
  $('setting-exec-mode').value = store.settings.executionMode || 'auto';
  $('setting-reset-tasks').checked = false;
  $('setting-room-name').value = room.name || '';
  $('setting-room-topic').value = room.topic || '';
  $('setting-workspace-dir').value = room.workspaceDir || '';
  $('setting-system-brief').value = room.systemBrief || '';

  const currentRoles = {};
  getEffectiveRoomAgents(room).forEach((a) => {
    currentRoles[a.id] = { badge: a.badge, rolePrompt: a.rolePrompt };
  });
  renderRoleEditorsInModal(currentRoles);

  $('btn-delete-room').style.visibility = store.rooms.length > 1 ? 'visible' : 'hidden';
  $('modal-settings').classList.remove('hidden');
}

/* Actions */
function setChatMode(mode) {
  store.chatMode = mode;
  $('mode-roundtable').classList.toggle('active', mode === 'roundtable');
  $('mode-debate').classList.toggle('active', mode === 'debate');
}

function switchWorkbenchTab(tabName) {
  document.querySelectorAll('.wb-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.wb-pane').forEach((pane) => {
    pane.classList.toggle('active', pane.id === `pane-${tabName}`);
  });
}

async function sendGroupChatMessage(rawText) {
  const message = (rawText || '').trim();
  const room = getActiveRoom();
  if (!message || !room || store.isStreaming) return;

  store.isStreaming = true;
  $('btn-send-chat').disabled = true;
  $('btn-send-chat').textContent = '토론 진행 중...';
  $('chat-input').value = '';

  const streamEl = $('messages-stream');
  const liveBubbles = new Map();

  try {
    const res = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roomId: room.id,
        message,
        mode: store.chatMode,
        rounds: store.chatMode === 'debate' ? 2 : 1
      })
    });

    if (!res.ok || !res.body) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || '단톡방 전송 실패');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    const handleSseBlock = (block) => {
      const lines = block.split(/\r?\n/);
      let eventName = 'message';
      let dataStr = '';
      for (const line of lines) {
        if (line.startsWith('event:')) eventName = line.slice(6).trim();
        else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
      }
      if (!dataStr) return;
      let payload;
      try {
        payload = JSON.parse(dataStr);
      } catch (_) {
        return;
      }

      if (eventName === 'user_message') {
        room.messages.push(payload.message);
        streamEl.appendChild(createMessageDom(payload.message));
        streamEl.scrollTop = streamEl.scrollHeight;
      } else if (eventName === 'round_start') {
        const divider = document.createElement('div');
        divider.className = 'round-divider';
        divider.textContent =
          payload.round === 1
            ? 'Round 1 · 각자 아이디어 & 초기 설계'
            : `Round ${payload.round} · 서로의 발언 비평 & 최종 합의`;
        streamEl.appendChild(divider);
        streamEl.scrollTop = streamEl.scrollHeight;
      } else if (eventName === 'agent_start') {
        const placeholderMsg = {
          id: payload.messageId,
          role: 'agent',
          agentId: payload.agentId,
          senderName: payload.senderName,
          badge: payload.badge,
          color: payload.color,
          round: payload.totalRounds > 1 ? payload.round : null,
          source: payload.source,
          timestamp: new Date().toISOString(),
          content: `_${payload.senderName}가 앞선 대화를 읽고 의견을 정리하고 있습니다..._`
        };
        const dom = createMessageDom(placeholderMsg);
        streamEl.appendChild(dom);
        liveBubbles.set(payload.messageId, { dom, rawText: '' });
        streamEl.scrollTop = streamEl.scrollHeight;
      } else if (eventName === 'agent_delta') {
        const entry = liveBubbles.get(payload.messageId);
        if (entry) {
          entry.rawText += payload.delta;
          const bubble = entry.dom.querySelector('.msg-bubble');
          if (bubble) bubble.innerHTML = renderMarkdown(entry.rawText);
          streamEl.scrollTop = streamEl.scrollHeight;
        }
      } else if (eventName === 'agent_done') {
        room.messages.push(payload.message);
        const existing = liveBubbles.get(payload.message.id);
        const finalDom = createMessageDom(payload.message);
        if (existing && existing.dom.parentNode) {
          existing.dom.parentNode.replaceChild(finalDom, existing.dom);
        } else {
          streamEl.appendChild(finalDom);
        }
        liveBubbles.delete(payload.message.id);
        renderRooms();
        streamEl.scrollTop = streamEl.scrollHeight;
      } else if (eventName === 'stream_complete') {
        if (payload.usageSummary) store.usageSummary = payload.usageSummary;
        if (payload.quotas) store.quotas = payload.quotas;
        renderAgents();
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let sepIdx;
      while ((sepIdx = buffer.indexOf('\n\n')) !== -1) {
        const block = buffer.slice(0, sepIdx);
        buffer = buffer.slice(sepIdx + 2);
        if (block.trim()) handleSseBlock(block);
      }
    }
  } catch (err) {
    alert(err.message);
  } finally {
    store.isStreaming = false;
    $('btn-send-chat').disabled = false;
    $('btn-send-chat').textContent = '단톡 전송';
  }
}

async function runSingleTask(taskId) {
  const task = store.tasks.find((t) => t.id === taskId);
  if (!task || task.status === 'running') return;
  task.status = 'running';
  renderTasks();

  try {
    const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}/run`, {
      method: 'POST'
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '업무 실행 실패');

    const idx = store.tasks.findIndex((t) => t.id === taskId);
    if (idx !== -1) store.tasks[idx] = data.task;
    if (Array.isArray(data.files)) store.files = data.files;
    if (data.room) {
      const rIdx = store.rooms.findIndex((r) => r.id === data.room.id);
      if (rIdx !== -1) store.rooms[rIdx] = data.room;
    }
    if (data.usageSummary) store.usageSummary = data.usageSummary;
    if (data.quotas) store.quotas = data.quotas;

    renderAgents();
    renderTasks();
    renderFiles();
    renderRooms();
    renderMessages();
    await selectAndLoadFile(data.task.targetFile);
  } catch (err) {
    task.status = 'failed';
    renderTasks();
    alert(`업무 실행 오류: ${err.message}`);
  }
}

async function runAllTasks() {
  const btn = $('btn-run-all-tasks');
  const roomTasks = getActiveRoomTasks();
  if (roomTasks.length === 0) return;

  btn.disabled = true;
  btn.textContent = '순차 실행 중...';
  try {
    for (const task of roomTasks) {
      await runSingleTask(task.id);
    }
    switchWorkbenchTab('files');
  } finally {
    btn.disabled = false;
    btn.textContent = '전체 실행';
  }
}

async function deleteTask(taskId) {
  await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, { method: 'DELETE' });
  store.tasks = store.tasks.filter((t) => t.id !== taskId);
  renderTasks();
}

async function refreshCliStatus() {
  const room = getActiveRoom();
  const q = room ? `?roomId=${encodeURIComponent(room.id)}` : '';
  const res = await fetch(`/api/status${q}`);
  const data = await res.json();
  store.cliStatus = data;
  renderAgents();
}

async function saveGlobalSettings(partial) {
  const res = await fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(partial)
  });
  const data = await res.json();
  if (res.ok) {
    store.settings = data.settings;
    store.agents = data.agents;
    store.cliStatus = data.cliStatus;
    renderAgents();
  }
}

async function bootstrap() {
  const res = await fetch('/api/bootstrap');
  const data = await res.json();
  store.settings = data.settings || {};
  store.cliStatus = data.cliStatus || { clis: {} };
  store.projectProfiles = data.projectProfiles || {};
  store.agents = data.agents || [];
  store.rooms = data.rooms || [];
  store.activeRoomId = store.rooms[0] ? store.rooms[0].id : null;
  store.tasks = data.tasks || [];
  store.files = data.files || [];
  store.usageSummary = data.usageSummary || {};
  store.quotas = data.quotas || {};

  populateProfileSelects();
  renderAllForActiveRoom();

  if (store.files.length > 0) {
    await selectAndLoadFile(store.files[0].path);
  }
}

/* Wire DOM Events */
document.addEventListener('DOMContentLoaded', () => {
  bootstrap();

  $('mode-roundtable').addEventListener('click', () => setChatMode('roundtable'));
  $('mode-debate').addEventListener('click', () => setChatMode('debate'));

  document.querySelectorAll('.mention-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const input = $('chat-input');
      const token = chip.dataset.mention || '';
      input.value = token + input.value.replace(/^@(전체|gemini|gpt|muse)\s+/i, '');
      input.focus();
    });
  });

  $('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    sendGroupChatMessage($('chat-input').value);
  });

  $('chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendGroupChatMessage($('chat-input').value);
    }
  });

  $('btn-clear-chat').addEventListener('click', async () => {
    const room = getActiveRoom();
    if (!room || store.isStreaming) return;
    const res = await fetch(`/api/rooms/${encodeURIComponent(room.id)}/clear`, { method: 'POST' });
    const data = await res.json();
    if (res.ok && data.room) {
      const idx = store.rooms.findIndex((r) => r.id === room.id);
      if (idx !== -1) store.rooms[idx] = data.room;
      renderRooms();
      renderMessages();
    }
  });

  document.querySelectorAll('.wb-tab').forEach((tab) => {
    tab.addEventListener('click', () => switchWorkbenchTab(tab.dataset.tab));
  });

  $('btn-toggle-task-form').addEventListener('click', () => {
    $('task-create-form').classList.toggle('hidden');
  });
  $('btn-cancel-task').addEventListener('click', () => {
    $('task-create-form').classList.add('hidden');
  });
  $('task-create-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const room = getActiveRoom();
    const payload = {
      roomId: room ? room.id : null,
      title: $('task-title-input').value,
      assignee: $('task-assignee-select').value,
      targetFile: $('task-file-input').value,
      instruction: $('task-instruction-input').value
    };
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok && data.task) {
      store.tasks.unshift(data.task);
      $('task-create-form').reset();
      $('task-file-input').value = 'docs/04_custom_output.md';
      $('task-create-form').classList.add('hidden');
      renderTasks();
    }
  });

  $('btn-run-all-tasks').addEventListener('click', runAllTasks);
  $('btn-refresh-files').addEventListener('click', loadFilesForActiveRoom);

  $('btn-copy-file').addEventListener('click', async () => {
    if (!store.selectedFileContent) return;
    await navigator.clipboard.writeText(store.selectedFileContent);
    $('btn-copy-file').textContent = '복사됨!';
    setTimeout(() => {
      $('btn-copy-file').textContent = '복사';
    }, 1200);
  });

  $('btn-download-file').addEventListener('click', () => {
    if (!store.selectedFilePath || !store.selectedFileContent) return;
    const blob = new Blob([store.selectedFileContent], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = store.selectedFilePath.split('/').pop() || 'output.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // Usage Dashboard Modal
  $('btn-open-usage').addEventListener('click', openUsageModal);
  $('btn-top-usage').addEventListener('click', openUsageModal);
  $('btn-refresh-usage').addEventListener('click', refreshUsageFromServer);
  $('btn-reset-usage').addEventListener('click', async () => {
    if (!confirm('스튜디오에 기록된 누적 토큰 카운터를 0으로 초기화할까요?')) return;
    const res = await fetch('/api/usage/reset', { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      store.usageSummary = data.usageSummary || {};
      store.quotas = data.quotas || {};
      renderAgents();
      renderUsageDashboardCards();
    }
  });

  // CLI Guide & Room Settings Modals
  $('btn-open-cli-guide').addEventListener('click', () => {
    refreshCliStatus();
    $('modal-cli-guide').classList.remove('hidden');
  });
  $('btn-recheck-in-modal').addEventListener('click', refreshCliStatus);
  $('btn-refresh-cli').addEventListener('click', refreshCliStatus);

  $('btn-open-settings').addEventListener('click', openRoomSettingsModal);
  $('btn-top-room-settings').addEventListener('click', openRoomSettingsModal);
  $('btn-edit-from-guide').addEventListener('click', openRoomSettingsModal);

  $('setting-room-profile').addEventListener('change', (e) => {
    const prof = store.projectProfiles[e.target.value];
    if (!prof) return;
    $('setting-system-brief').value = prof.systemBrief || '';
    $('setting-room-topic').value = prof.defaultTopic || '';
    renderRoleEditorsInModal(prof.roles);
  });

  $('btn-save-settings').addEventListener('click', async () => {
    const room = getActiveRoom();
    if (!room) return;

    const agentOverrides = {};
    store.agents.forEach((base) => {
      const badgeEl = document.querySelector(`[data-role-badge="${base.id}"]`);
      const promptEl = document.querySelector(`[data-role-prompt="${base.id}"]`);
      agentOverrides[base.id] = {
        badge: badgeEl ? badgeEl.value.trim() : '',
        rolePrompt: promptEl ? promptEl.value.trim() : ''
      };
    });

    await saveGlobalSettings({
      executionMode: $('setting-exec-mode').value
    });

    const res = await fetch(`/api/rooms/${encodeURIComponent(room.id)}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: $('setting-room-name').value,
        topic: $('setting-room-topic').value,
        profileId: $('setting-room-profile').value,
        workspaceDir: $('setting-workspace-dir').value,
        systemBrief: $('setting-system-brief').value,
        agentOverrides,
        resetTasksToProfile: $('setting-reset-tasks').checked
      })
    });
    const data = await res.json();
    if (res.ok && data.room) {
      const rIdx = store.rooms.findIndex((r) => r.id === room.id);
      if (rIdx !== -1) store.rooms[rIdx] = data.room;
      if (Array.isArray(data.tasks)) store.tasks = data.tasks;
      if (Array.isArray(data.files)) store.files = data.files;
      renderAllForActiveRoom();
      $('modal-settings').classList.add('hidden');
    } else {
      alert(data.error || '방 설정 저장 실패');
    }
  });

  $('btn-delete-room').addEventListener('click', async () => {
    const room = getActiveRoom();
    if (!room || store.rooms.length <= 1) return;
    if (!confirm(`"${room.name}" 단톡방 목록을 삭제할까요? (디스크에 생성된 작업 파일은 삭제되지 않습니다)`)) return;

    const res = await fetch(`/api/rooms/${encodeURIComponent(room.id)}`, { method: 'DELETE' });
    const data = await res.json();
    if (res.ok) {
      store.rooms = data.rooms;
      store.tasks = data.tasks;
      store.activeRoomId = data.activeRoomId;
      store.files = data.files || [];
      renderAllForActiveRoom();
      $('modal-settings').classList.add('hidden');
    }
  });

  $('btn-new-room').addEventListener('click', () => {
    const prof = store.projectProfiles.software || Object.values(store.projectProfiles)[0];
    if (prof) {
      $('new-room-profile-select').value = prof.id;
      $('new-room-topic-input').value = prof.defaultTopic || '';
    }
    $('modal-new-room').classList.remove('hidden');
    $('new-room-name-input').focus();
  });

  $('new-room-profile-select').addEventListener('change', (e) => {
    const prof = store.projectProfiles[e.target.value];
    if (prof) {
      $('new-room-topic-input').value = prof.defaultTopic || '';
    }
  });

  $('new-room-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profileId: $('new-room-profile-select').value,
        name: $('new-room-name-input').value,
        topic: $('new-room-topic-input').value,
        workspaceDir: $('new-room-ws-input').value,
        seedTasks: $('new-room-seed-tasks').checked
      })
    });
    const data = await res.json();
    if (res.ok && data.room) {
      store.rooms.unshift(data.room);
      store.activeRoomId = data.room.id;
      if (Array.isArray(data.tasks)) store.tasks = data.tasks;
      store.files = data.files || [];
      store.selectedFilePath = null;
      store.selectedFileContent = '';
      $('new-room-form').reset();
      $('modal-new-room').classList.add('hidden');
      renderAllForActiveRoom();
    } else {
      alert(data.error || '단톡방 생성 실패');
    }
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $(btn.dataset.closeModal).classList.add('hidden');
    });
  });

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(btn.dataset.copy);
      const prev = btn.textContent;
      btn.textContent = '복사됨';
      setTimeout(() => {
        btn.textContent = prev;
      }, 1200);
    });
  });
});
