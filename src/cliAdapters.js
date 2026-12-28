'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { normalizeUsageObject } = require('./usageTracker');

const IS_WIN = process.platform === 'win32';
const IS_REMOTE_PREVIEW_SANDBOX = Boolean(
  process.env.AGY_PLUGIN_PROXY || fs.existsSync('/opt/antigravity/tokens')
);

function getWindowsCandidatePaths(binaryName) {
  if (!IS_WIN) return [];
  const appData = process.env.APPDATA || '';
  const localAppData = process.env.LOCALAPPDATA || '';
  const userProfile = process.env.USERPROFILE || os.homedir();

  const map = {
    codex: [
      path.join(appData, 'npm', 'codex.cmd'),
      path.join(appData, 'npm', 'codex.exe'),
      path.join(localAppData, 'Programs', 'codex', 'codex.exe')
    ],
    agy: [
      path.join(localAppData, 'agy', 'bin', 'agy.exe'),
      path.join(localAppData, 'agy', 'bin', 'agy.cmd'),
      path.join(userProfile, '.local', 'bin', 'agy.exe')
    ],
    gemini: [
      path.join(appData, 'npm', 'gemini.cmd'),
      path.join(appData, 'npm', 'gemini.exe')
    ],
    muse: [
      path.join(localAppData, 'muse', 'bin', 'muse.exe'),
      path.join(localAppData, 'Programs', 'muse', 'muse.exe'),
      path.join(userProfile, '.muse', 'bin', 'muse.exe'),
      path.join(userProfile, '.local', 'bin', 'muse.exe'),
      path.join(appData, 'npm', 'muse.cmd')
    ]
  };

  return (map[binaryName] || []).filter((p) => p && fs.existsSync(p));
}

function locateBinary(binaryName) {
  if (!binaryName) return null;
  if (path.isAbsolute(binaryName) && fs.existsSync(binaryName)) {
    return binaryName;
  }

  const lookupCmd = IS_WIN ? 'where.exe' : 'which';
  try {
    const res = spawnSync(lookupCmd, [binaryName], {
      encoding: 'utf8',
      timeout: 3000,
      windowsHide: true
    });
    if (res.status === 0 && res.stdout) {
      const lines = res.stdout
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (IS_WIN) {
        const preferred =
          lines.find((l) => l.toLowerCase().endsWith('.exe')) ||
          lines.find((l) => l.toLowerCase().endsWith('.cmd')) ||
          lines[0];
        if (preferred) return preferred;
      } else if (lines[0]) {
        return lines[0];
      }
    }
  } catch (_) {}

  const winCandidates = getWindowsCandidatePaths(binaryName);
  if (winCandidates.length > 0) return winCandidates[0];

  if (!IS_WIN) {
    const home = os.homedir();
    const unixCandidates = [
      path.join(home, '.local', 'bin', binaryName),
      path.join(home, '.npm-global', 'bin', binaryName),
      path.join('/usr/local/bin', binaryName)
    ];
    for (const candidate of unixCandidates) {
      if (fs.existsSync(candidate)) return candidate;
    }
  }

  return null;
}

function detectAllClis(customPaths = {}) {
  const codexBin = locateBinary(customPaths.gpt || 'codex');
  const agyBin = locateBinary(customPaths.gemini || 'agy');
  const geminiLegacyBin = agyBin ? null : locateBinary('gemini');
  const museBin = locateBinary(customPaths.muse || 'muse');

  const onRemotePreview = IS_REMOTE_PREVIEW_SANDBOX;

  return {
    platform: process.platform,
    isWindows: IS_WIN,
    isRemotePreviewSandbox: onRemotePreview,
    clis: {
      gpt: {
        installed: Boolean(codexBin) && !onRemotePreview,
        binaryPath: onRemotePreview ? null : codexBin,
        variant: 'codex',
        installCmdWin: 'npm install -g @openai/codex',
        loginCmdWin: 'codex login',
        docsNote: '브라우저에서 "Sign in with ChatGPT"로 로그인 (API 키 불필요)'
      },
      gemini: {
        installed: Boolean(agyBin || geminiLegacyBin) && !onRemotePreview,
        binaryPath: onRemotePreview ? null : agyBin || geminiLegacyBin,
        variant: agyBin ? 'agy' : geminiLegacyBin ? 'gemini' : 'agy',
        installCmdWin: 'irm https://antigravity.google/cli/install.ps1 | iex',
        loginCmdWin: 'agy',
        docsNote:
          'Google AI Pro / 무료 계정 공식 Antigravity CLI (기존 gemini CLI도 자동 호환)'
      },
      muse: {
        installed: Boolean(museBin) && !onRemotePreview,
        binaryPath: onRemotePreview ? null : museBin,
        variant: 'muse',
        installCmdWin: 'irm https://dev.meta.ai/install.ps1 | iex',
        loginCmdWin: 'muse',
        docsNote: '첫 실행 시 브라우저에서 Meta Muse 계정으로 로그인'
      }
    }
  };
}

function quoteForWinCmdIfNeeded(arg) {
  if (!IS_WIN) return arg;
  if (/[\s"&|<>^()]/.test(arg)) {
    return `"${arg.replace(/"/g, '""')}"`;
  }
  return arg;
}

function spawnCrossPlatform(binPath, args, options = {}) {
  const lower = binPath.toLowerCase();
  const needsShell = IS_WIN && (lower.endsWith('.cmd') || lower.endsWith('.bat'));
  const finalBin = needsShell ? quoteForWinCmdIfNeeded(binPath) : binPath;
  const finalArgs = needsShell ? args.map(quoteForWinCmdIfNeeded) : args;

  return spawn(finalBin, finalArgs, {
    cwd: options.cwd || process.cwd(),
    shell: needsShell,
    windowsHide: true,
    env: {
      ...process.env,
      PYTHONIOENCODING: 'utf-8',
      FORCE_COLOR: '0',
      NO_COLOR: '1'
    },
    stdio: ['pipe', 'pipe', 'pipe']
  });
}

function stripAnsi(text) {
  if (!text) return '';
  return text.replace(
    // eslint-disable-next-line no-control-regex
    /[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g,
    ''
  );
}

/**
 * OpenAI Codex CLI (`codex exec --json ... -o <outFile> -`)
 * Note: omits --ephemeral so Codex persists rate_limits (5h & weekly used_percent)
 * to ~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl, while --json streams exact turn.completed.usage!
 */
async function runCodex({ binPath, prompt, workspaceDir, allowWrite, timeoutMs = 240000 }) {
  const outFile = path.join(
    os.tmpdir(),
    `mechanomancer-codex-${Date.now()}-${Math.random().toString(36).slice(2)}.md`
  );

  const args = allowWrite
    ? ['exec', '--json', '-s', 'workspace-write', '--skip-git-repo-check', '-C', workspaceDir, '-o', outFile, '-']
    : ['exec', '--json', '-s', 'read-only', '--skip-git-repo-check', '-C', workspaceDir, '-o', outFile, '-'];

  return new Promise((resolve, reject) => {
    const child = spawnCrossPlatform(binPath, args, { cwd: workspaceDir });
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      try {
        if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
      } catch (_) {}
      reject(err);
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      let fileOutput = '';
      try {
        if (fs.existsSync(outFile)) {
          fileOutput = fs.readFileSync(outFile, 'utf8').trim();
          fs.unlinkSync(outFile);
        }
      } catch (_) {}

      if (timedOut) {
        return reject(new Error('Codex CLI 응답 시간이 초과되었습니다 (4분).'));
      }

      // Parse JSONL events from stdout for turn.completed.usage & backup message items
      let rawUsage = null;
      const jsonMessages = [];
      for (const line of stdout.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('{')) continue;
        try {
          const evt = JSON.parse(trimmed);
          if (evt.usage) {
            rawUsage = evt.usage;
          }
          if (evt.type === 'item.completed' && evt.item && typeof evt.item.text === 'string') {
            jsonMessages.push(evt.item.text);
          } else if (evt.message && typeof evt.message.content === 'string') {
            jsonMessages.push(evt.message.content);
          }
        } catch (_) {}
      }

      const finalResponse =
        fileOutput ||
        (jsonMessages.length > 0 ? jsonMessages[jsonMessages.length - 1].trim() : stripAnsi(stdout).trim());

      if (code !== 0 && !finalResponse) {
        return reject(
          new Error(
            `Codex CLI 실행 오류 (code ${code}): ${stripAnsi(stderr).trim() || 'codex login 상태를 확인하세요.'}`
          )
        );
      }

      const usage = normalizeUsageObject(rawUsage || {}, prompt, finalResponse);
      resolve({ text: finalResponse, usage });
    });

    child.stdin.write(prompt, 'utf8');
    child.stdin.end();
  });
}

/**
 * Google Antigravity CLI (`agy --input-format stream-json --output-format stream-json`)
 * Captures exact result.usage: { input_tokens, output_tokens, thinking_tokens, cache_read_tokens, total_tokens }
 */
async function runAgy({ binPath, prompt, workspaceDir, allowWrite, onDelta, timeoutMs = 240000 }) {
  const args = ['--input-format', 'stream-json', '--output-format', 'stream-json'];
  if (allowWrite) {
    args.push('--dangerously-skip-permissions');
  }

  return new Promise((resolve, reject) => {
    const child = spawnCrossPlatform(binPath, args, { cwd: workspaceDir });
    let buffer = '';
    let streamedText = '';
    let finalResultText = '';
    let rawUsage = null;
    let errorMessage = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');

    const processLine = (line) => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('{')) return;
      try {
        const evt = JSON.parse(trimmed);
        if (evt.event === 'step_update' && evt.step_update) {
          if (evt.step_update.text_delta) {
            streamedText += evt.step_update.text_delta;
            if (typeof onDelta === 'function') {
              onDelta(evt.step_update.text_delta);
            }
          }
          if (evt.step_update.usage) {
            rawUsage = evt.step_update.usage;
          }
        } else if (evt.event === 'result' && evt.result) {
          if (evt.result.usage) {
            rawUsage = evt.result.usage;
          }
          if (evt.result.status === 'ERROR') {
            errorMessage = evt.result.error || 'Antigravity CLI 오류';
          } else if (evt.result.response) {
            finalResultText = evt.result.response;
          }
        }
      } catch (_) {}
    };

    child.stdout.on('data', (chunk) => {
      buffer += chunk;
      let idx;
      while ((idx = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 1);
        processLine(line);
      }
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (buffer.trim()) processLine(buffer);

      if (timedOut) {
        return reject(new Error('Antigravity CLI (agy) 응답 시간이 초과되었습니다 (4분).'));
      }
      if (errorMessage) {
        return reject(new Error(errorMessage));
      }
      const output = (finalResultText || streamedText).trim();
      if (code !== 0 && !output) {
        return reject(
          new Error(
            `Antigravity CLI 오류 (code ${code}): ${stripAnsi(stderr).trim() || '터미널에서 agy 를 실행해 Google 로그인을 먼저 완료하세요.'}`
          )
        );
      }
      const usage = normalizeUsageObject(rawUsage || {}, prompt, output);
      resolve({ text: output, usage });
    });

    const payload = JSON.stringify({
      event: 'user',
      message: { content: prompt }
    });
    child.stdin.write(payload + '\n', 'utf8');
    child.stdin.end();
  });
}

async function runLegacyGemini({ binPath, prompt, workspaceDir, allowWrite, timeoutMs = 240000 }) {
  const args = [
    '-p',
    'Read the complete instruction and context from stdin and respond directly in the requested format.',
    '--output-format',
    'json'
  ];
  if (allowWrite) {
    args.push('--yolo');
  }

  return new Promise((resolve, reject) => {
    const child = spawnCrossPlatform(binPath, args, { cwd: workspaceDir });
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) {
        return reject(new Error('Gemini CLI 응답 시간이 초과되었습니다 (4분).'));
      }
      let output = stripAnsi(stdout).trim();
      let rawUsage = {};
      if (output.startsWith('{')) {
        try {
          const parsed = JSON.parse(output);
          if (typeof parsed.response === 'string') output = parsed.response.trim();
          if (parsed.stats && parsed.stats.models) {
            let inp = 0;
            let out = 0;
            for (const m of Object.values(parsed.stats.models)) {
              inp += Number(m.tokens?.prompt || 0);
              out += Number(m.tokens?.candidates || 0);
            }
            rawUsage = { input_tokens: inp, output_tokens: out, total_tokens: inp + out };
          }
        } catch (_) {}
      }

      if (code !== 0 && !output) {
        return reject(
          new Error(
            `Gemini CLI 오류 (code ${code}): ${stripAnsi(stderr).trim() || '터미널에서 gemini 로그인 상태를 확인하세요.'}`
          )
        );
      }
      const usage = normalizeUsageObject(rawUsage, prompt, output);
      resolve({ text: output, usage });
    });

    child.stdin.write(prompt, 'utf8');
    child.stdin.end();
  });
}

/**
 * Meta Muse Code CLI (`muse exec --json --prompt-file ...`)
 * Parses JSONL events (including run.usage) or plain stdout text gracefully.
 */
async function runMuse({ binPath, prompt, workspaceDir, allowWrite, timeoutMs = 240000 }) {
  const promptFile = path.join(
    os.tmpdir(),
    `mechanomancer-muse-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`
  );
  fs.writeFileSync(promptFile, prompt, 'utf8');

  const args = allowWrite
    ? [
        'exec',
        '--json',
        '--prompt-file',
        promptFile,
        '--disable-approval',
        '--disable-request-user-input',
        '--trust-workspace',
        '--workspace',
        workspaceDir
      ]
    : [
        'exec',
        '--json',
        '--prompt-file',
        promptFile,
        '--disable-request-user-input',
        '--workspace',
        workspaceDir
      ];

  return new Promise((resolve, reject) => {
    const child = spawnCrossPlatform(binPath, args, { cwd: workspaceDir });
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    const cleanup = () => {
      clearTimeout(timer);
      try {
        if (fs.existsSync(promptFile)) fs.unlinkSync(promptFile);
      } catch (_) {}
    };

    child.on('error', (err) => {
      cleanup();
      reject(err);
    });

    child.on('close', (code) => {
      cleanup();
      if (timedOut) {
        return reject(new Error('Muse Code CLI 응답 시간이 초과되었습니다 (4분).'));
      }

      const rawClean = stripAnsi(stdout).trim();
      let extractedText = '';
      let deltaBuffer = '';
      let rawUsage = null;
      const nonJsonLines = [];

      for (const line of rawClean.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        if (trimmed.startsWith('{')) {
          try {
            const evt = JSON.parse(trimmed);
            if (evt.usage) rawUsage = evt.usage;
            if (evt.run && evt.run.usage) rawUsage = evt.run.usage;
            if (evt.type === 'run.usage' && evt.data) rawUsage = evt.data;

            if (typeof evt.response === 'string') extractedText = evt.response;
            else if (typeof evt.text === 'string') extractedText = evt.text;
            else if (typeof evt.delta === 'string') deltaBuffer += evt.delta;
            else if (evt.message && typeof evt.message.content === 'string') {
              extractedText = evt.message.content;
            }
            continue;
          } catch (_) {}
        }
        nonJsonLines.push(line);
      }

      const finalOutput = (extractedText || deltaBuffer || nonJsonLines.join('\n')).trim();
      if (code !== 0 && !finalOutput) {
        return reject(
          new Error(
            `Muse Code CLI 오류 (code ${code}): ${stripAnsi(stderr).trim() || '터미널에서 muse 실행 후 /login 으로 로그인하세요.'}`
          )
        );
      }

      const usage = normalizeUsageObject(rawUsage || {}, prompt, finalOutput);
      resolve({ text: finalOutput, usage });
    });

    child.stdin.end();
  });
}

async function invokeAgentCli({
  agentId,
  cliInfo,
  prompt,
  workspaceDir,
  allowWrite = false,
  onDelta
}) {
  if (!cliInfo || !cliInfo.installed || !cliInfo.binaryPath) {
    throw new Error(`${agentId} CLI가 아직 설치되지 않았거나 미리보기 모드입니다.`);
  }

  if (agentId === 'gpt') {
    return runCodex({
      binPath: cliInfo.binaryPath,
      prompt,
      workspaceDir,
      allowWrite
    });
  }

  if (agentId === 'gemini') {
    if (cliInfo.variant === 'agy') {
      return runAgy({
        binPath: cliInfo.binaryPath,
        prompt,
        workspaceDir,
        allowWrite,
        onDelta
      });
    }
    return runLegacyGemini({
      binPath: cliInfo.binaryPath,
      prompt,
      workspaceDir,
      allowWrite
    });
  }

  if (agentId === 'muse') {
    return runMuse({
      binPath: cliInfo.binaryPath,
      prompt,
      workspaceDir,
      allowWrite
    });
  }

  throw new Error(`알 수 없는 에이전트 어댑터: ${agentId}`);
}

module.exports = {
  detectAllClis,
  invokeAgentCli
};
