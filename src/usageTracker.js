'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const IS_WIN = process.platform === 'win32';
const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Estimates UTF-8 / Korean+English mixed token count when running in preview simulation
 * or if an older CLI version omits JSON usage fields.
 */
function estimateTokensFromText(inputText = '', outputText = '') {
  const countPiece = (str) => {
    const s = String(str || '');
    if (!s) return 0;
    // Korean syllables average ~0.7–1.1 tokens/char, ASCII ~0.25 tokens/char
    let cjk = 0;
    let ascii = 0;
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      if (code >= 0xac00 && code <= 0xd7a3) cjk++;
      else ascii++;
    }
    return Math.max(1, Math.round(cjk * 0.85 + ascii * 0.27));
  };

  const inputTokens = countPiece(inputText);
  const outputTokens = countPiece(outputText);
  return {
    inputTokens,
    outputTokens,
    reasoningTokens: 0,
    cachedTokens: 0,
    totalTokens: inputTokens + outputTokens,
    estimated: true
  };
}

function normalizeUsageObject(raw = {}, fallbackInput = '', fallbackOutput = '') {
  const inp = Number(raw.inputTokens ?? raw.input_tokens ?? 0);
  const out = Number(raw.outputTokens ?? raw.output_tokens ?? 0);
  const reasoning = Number(
    raw.reasoningTokens ??
      raw.reasoning_tokens ??
      raw.thinking_tokens ??
      raw.reasoning_output_tokens ??
      0
  );
  const cached = Number(
    raw.cachedTokens ??
      raw.cached_tokens ??
      raw.cache_read_tokens ??
      raw.cached_input_tokens ??
      0
  );
  const total = Number(raw.totalTokens ?? raw.total_tokens ?? inp + out);

  if (total > 0 || inp > 0 || out > 0) {
    return {
      inputTokens: inp,
      outputTokens: out,
      reasoningTokens: reasoning,
      cachedTokens: cached,
      totalTokens: total || inp + out,
      estimated: Boolean(raw.estimated)
    };
  }
  return estimateTokensFromText(fallbackInput, fallbackOutput);
}

/**
 * Computes rolling 5-hour, today, 7-day weekly, and cumulative token totals
 * from recorded turn events stored in studio-state.json.
 */
function summarizeLedgerEvents(events = [], agentIds = ['gemini', 'gpt', 'muse']) {
  const now = Date.now();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();

  const summary = {};
  for (const id of agentIds) {
    summary[id] = {
      fiveHour: { turns: 0, inputTokens: 0, outputTokens: 0, reasoningTokens: 0, cachedTokens: 0, totalTokens: 0 },
      today: { turns: 0, inputTokens: 0, outputTokens: 0, reasoningTokens: 0, cachedTokens: 0, totalTokens: 0 },
      weekly: { turns: 0, inputTokens: 0, outputTokens: 0, reasoningTokens: 0, cachedTokens: 0, totalTokens: 0 },
      allTime: { turns: 0, inputTokens: 0, outputTokens: 0, reasoningTokens: 0, cachedTokens: 0, totalTokens: 0 },
      lastTurnAt: null
    };
  }

  for (const ev of events) {
    if (!ev || !summary[ev.agentId]) continue;
    const ts = new Date(ev.timestamp || 0).getTime();
    const bucket = summary[ev.agentId];
    const add = (target) => {
      target.turns += 1;
      target.inputTokens += Number(ev.inputTokens || 0);
      target.outputTokens += Number(ev.outputTokens || 0);
      target.reasoningTokens += Number(ev.reasoningTokens || 0);
      target.cachedTokens += Number(ev.cachedTokens || 0);
      target.totalTokens += Number(ev.totalTokens || 0);
    };

    add(bucket.allTime);
    if (ts >= now - SEVEN_DAYS_MS) add(bucket.weekly);
    if (ts >= todayMs) add(bucket.today);
    if (ts >= now - FIVE_HOURS_MS) add(bucket.fiveHour);
    if (!bucket.lastTurnAt || ev.timestamp > bucket.lastTurnAt) {
      bucket.lastTurnAt = ev.timestamp;
    }
  }

  return summary;
}

function quoteWin(arg) {
  if (!IS_WIN) return arg;
  if (/[\s"&|<>^()]/.test(arg)) return `"${arg.replace(/"/g, '""')}"`;
  return arg;
}

function runQuickCli(binPath, args, timeoutMs = 8000) {
  return new Promise((resolve) => {
    if (!binPath) return resolve({ ok: false, stdout: '', stderr: 'not installed' });
    const lower = binPath.toLowerCase();
    const needsShell = IS_WIN && (lower.endsWith('.cmd') || lower.endsWith('.bat'));
    const child = spawn(
      needsShell ? quoteWin(binPath) : binPath,
      needsShell ? args.map(quoteWin) : args,
      {
        shell: needsShell,
        windowsHide: true,
        env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', PYTHONIOENCODING: 'utf-8' },
        stdio: ['ignore', 'pipe', 'pipe']
      }
    );

    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      resolve({ ok: false, stdout, stderr: 'timeout' });
    }, timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d) => {
      stdout += d;
    });
    child.stderr.on('data', (d) => {
      stderr += d;
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ ok: false, stdout: '', stderr: err.message });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ ok: code === 0, stdout: stdout.trim(), stderr: stderr.trim() });
    });
  });
}

/**
 * 1. OpenAI Codex Subscription Quota Inspector
 * Scans newest rollout-*.jsonl file in ~/.codex/sessions/YYYY/MM/DD/ for rate_limits
 * ({ primary / secondary: { used_percent, window_minutes, resets_at } }).
 */
function inspectCodexLocalQuota() {
  const codexHome = process.env.CODEX_HOME || path.join(os.homedir(), '.codex');
  const sessionsRoot = path.join(codexHome, 'sessions');
  if (!fs.existsSync(sessionsRoot)) return null;

  const jsonlFiles = [];
  const walk = (dir, depth = 0) => {
    if (depth > 4) return;
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (_) {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(full, depth + 1);
      } else if (e.name.endsWith('.jsonl')) {
        try {
          const st = fs.statSync(full);
          jsonlFiles.push({ path: full, mtimeMs: st.mtimeMs, size: st.size });
        } catch (_) {}
      }
    }
  };

  walk(sessionsRoot);
  if (jsonlFiles.length === 0) return null;
  jsonlFiles.sort((a, b) => b.mtimeMs - a.mtimeMs);

  // Inspect up to 3 most recent session rollout files
  for (const candidate of jsonlFiles.slice(0, 3)) {
    try {
      const maxRead = Math.min(candidate.size, 512 * 1024);
      const fd = fs.openSync(candidate.path, 'r');
      const buf = Buffer.alloc(maxRead);
      fs.readSync(fd, buf, 0, maxRead, Math.max(0, candidate.size - maxRead));
      fs.closeSync(fd);

      const lines = buf.toString('utf8').split(/\r?\n/).reverse();
      for (const line of lines) {
        if (!line.includes('rate_limits')) continue;
        try {
          const obj = JSON.parse(line);
          const rl =
            obj.rate_limits ||
            (obj.payload && obj.payload.rate_limits) ||
            (obj.info && obj.info.rate_limits);
          if (rl && (rl.primary || rl.secondary)) {
            const windows = [rl.primary, rl.secondary].filter(Boolean);
            const fiveHr = windows.find((w) => Number(w.window_minutes) <= 360) || rl.primary;
            const weekly = windows.find((w) => Number(w.window_minutes) >= 1440) || rl.secondary;
            return {
              source: 'codex-session-log',
              tier: 'ChatGPT Plus / Pro (Codex)',
              fiveHourUsedPct:
                fiveHr && fiveHr.used_percent != null ? Math.round(Number(fiveHr.used_percent)) : null,
              fiveHourResetAt:
                fiveHr && fiveHr.resets_at
                  ? new Date(Number(fiveHr.resets_at) * 1000).toISOString()
                  : null,
              weeklyUsedPct:
                weekly && weekly.used_percent != null ? Math.round(Number(weekly.used_percent)) : null,
              weeklyResetAt:
                weekly && weekly.resets_at
                  ? new Date(Number(weekly.resets_at) * 1000).toISOString()
                  : null,
              capturedAt: new Date(candidate.mtimeMs).toISOString(),
              rawNote: '~/.codex/sessions 로컬 세션 로그에서 구독 한도 스냅샷을 읽었습니다.'
            };
          }
        } catch (_) {}
      }
    } catch (_) {}
  }

  return null;
}

/**
 * 2. Meta Muse Subscription Quota Inspector (`muse usage --json`)
 * Does NOT consume a model turn.
 */
async function inspectMuseQuota(binPath) {
  if (!binPath) return null;
  let res = await runQuickCli(binPath, ['usage', '--json'], 8000);
  if (!res.ok || !res.stdout) {
    res = await runQuickCli(binPath, ['usage'], 8000);
  }
  if (!res.stdout) return null;

  try {
    const parsed = JSON.parse(res.stdout);
    const tier =
      parsed.subs_tier_name ||
      parsed.tier ||
      parsed.plan ||
      'Meta Muse Subscription';

    const fiveHrPct =
      parsed.five_hour_percent ??
      parsed.window_percent ??
      parsed.current_window?.used_percent ??
      parsed.window?.used_percent ??
      null;
    const weeklyPct =
      parsed.weekly_percent ??
      parsed.weekly?.used_percent ??
      null;

    const toIso = (val) => {
      if (!val) return null;
      const n = Number(val);
      if (!Number.isNaN(n)) {
        return new Date(n > 1e11 ? n : n * 1000).toISOString();
      }
      return String(val);
    };

    return {
      source: 'muse-usage-cli',
      tier,
      fiveHourUsedPct: fiveHrPct != null ? Math.round(Number(fiveHrPct)) : null,
      fiveHourResetAt: toIso(parsed.current_window?.resets_at || parsed.window?.resets_at || parsed.resets_at),
      weeklyUsedPct: weeklyPct != null ? Math.round(Number(weeklyPct)) : null,
      weeklyResetAt: toIso(parsed.weekly?.resets_at || parsed.weekly_resets_at),
      capturedAt: new Date().toISOString(),
      rawNote: res.stdout.slice(0, 400)
    };
  } catch (_) {
    // Fallback regex parse on plain-text `muse usage`
    const pctMatches = [...res.stdout.matchAll(/(\d{1,3}(?:\.\d+)?)\s*%/g)].map((m) =>
      Math.round(Number(m[1]))
    );
    return {
      source: 'muse-usage-text',
      tier: 'Meta Muse',
      fiveHourUsedPct: pctMatches[0] != null ? pctMatches[0] : null,
      fiveHourResetAt: null,
      weeklyUsedPct: pctMatches[1] != null ? pctMatches[1] : null,
      weeklyResetAt: null,
      capturedAt: new Date().toISOString(),
      rawNote: res.stdout.slice(0, 400)
    };
  }
}

/**
 * 3. Google Antigravity / Gemini Subscription Quota Inspector (`agy -p /usage`)
 * Handled directly by CLI without running a model turn.
 */
async function inspectGeminiQuota(cliInfo) {
  if (!cliInfo || !cliInfo.binaryPath || cliInfo.variant !== 'agy') return null;
  const res = await runQuickCli(cliInfo.binaryPath, ['-p', '/usage'], 8000);
  if (!res.stdout) return null;

  const text = res.stdout;
  const pctMatches = [...text.matchAll(/(\d{1,3}(?:\.\d+)?)\s*%/g)].map((m) =>
    Math.round(Number(m[1]))
  );
  const planMatch = text.match(/(Google AI Pro|Google AI Ultra|Google AI Plus|Team Standard|Team Premium|Free)/i);

  return {
    source: 'agy-usage-cli',
    tier: planMatch ? planMatch[1] : 'Google Account (Antigravity)',
    fiveHourUsedPct: pctMatches[0] != null ? pctMatches[0] : null,
    fiveHourResetAt: null,
    weeklyUsedPct: pctMatches[1] != null ? pctMatches[1] : null,
    weeklyResetAt: null,
    capturedAt: new Date().toISOString(),
    rawNote: text.slice(0, 500)
  };
}

/**
 * Fetches live subscription quota snapshots for all 3 providers (or simulated preview gauges
 * when running in preview sandbox before local CLIs are installed).
 */
async function fetchSubscriptionQuotas(cliDetection, ledgerSummary) {
  const clis = (cliDetection && cliDetection.clis) || {};
  const quotas = {};

  // GPT / Codex
  const codexLive = clis.gpt && clis.gpt.installed ? inspectCodexLocalQuota() : null;
  quotas.gpt = codexLive || buildEstimatedQuotaCard('gpt', clis.gpt, ledgerSummary.gpt);

  // Gemini / AGY
  const geminiLive =
    clis.gemini && clis.gemini.installed ? await inspectGeminiQuota(clis.gemini) : null;
  quotas.gemini = geminiLive || buildEstimatedQuotaCard('gemini', clis.gemini, ledgerSummary.gemini);

  // Meta Muse
  const museLive =
    clis.muse && clis.muse.installed ? await inspectMuseQuota(clis.muse.binaryPath) : null;
  quotas.muse = museLive || buildEstimatedQuotaCard('muse', clis.muse, ledgerSummary.muse);

  return quotas;
}

function buildEstimatedQuotaCard(agentId, cliInfo, agentLedger) {
  const fiveHrTokens = (agentLedger && agentLedger.fiveHour.totalTokens) || 0;
  const weeklyTokens = (agentLedger && agentLedger.weekly.totalTokens) || 0;

  // Soft reference budgets for visual gauge when provider doesn't emit a live % yet
  const soft5hBudget = 250000;
  const softWeekBudget = 1500000;
  const est5hPct = Math.min(100, Math.round((fiveHrTokens / soft5hBudget) * 100));
  const estWeekPct = Math.min(100, Math.round((weeklyTokens / softWeekBudget) * 100));

  const tierMap = {
    gemini: 'Google AI Pro / 무료 계정',
    gpt: 'ChatGPT Plus / Pro (Codex)',
    muse: 'Meta Muse 구독 / 무료 티어'
  };

  return {
    source: cliInfo && cliInfo.installed ? 'local-token-meter' : 'preview-meter',
    isEstimatedWindow: true,
    tier: tierMap[agentId] || agentId,
    fiveHourUsedPct: est5hPct,
    fiveHourResetAt: null,
    weeklyUsedPct: estWeekPct,
    weeklyResetAt: null,
    capturedAt: new Date().toISOString(),
    rawNote:
      cliInfo && cliInfo.installed
        ? '이 스튜디오에서 실행한 실시간 입·출력 토큰 기준 추정치입니다 (첫 CLI 세션 이후 공식 한도 %가 자동 동기화됩니다).'
        : '미리보기 모드 토큰 측정치입니다. Windows PC에서 구독 CLI 로그인 시 실제 5시간/주간 구독 한도와 연동됩니다.'
  };
}

module.exports = {
  estimateTokensFromText,
  normalizeUsageObject,
  summarizeLedgerEvents,
  fetchSubscriptionQuotas
};
