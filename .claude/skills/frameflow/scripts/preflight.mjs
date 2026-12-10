#!/usr/bin/env node
// Hardware + toolchain check with self-healing (--fix).
// Usage: node preflight.mjs [--out profile.json] [--json] [--fix] [--with-whisper]
//   --fix installs what is missing into ./tools (ffmpeg, python venv, edge-tts, pypdf, pillow, yt-dlp, HyperFrames, Chrome).
//   --with-whisper also installs openai-whisper (large: PyTorch, 1-3 GB). Only needed to time your own recordings or reference videos.
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.noDeprecation = true; // shell:true is needed for .cmd shims on Windows; arguments here are fixed strings

const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const outFile = outIdx >= 0 ? args[outIdx + 1] : null;
const asJson = args.includes('--json');
const doFix = args.includes('--fix');
const withWhisper = args.includes('--with-whisper');

const q = (s) => (process.platform === 'win32' && /\s/.test(s) ? `"${s}"` : s);
const needsShell = (cmd) => process.platform === 'win32' && ['npm', 'npx', 'hyperframes'].includes(cmd);
const run = (cmd, a = [], opts = {}) => {
  const sh = opts.shell ?? needsShell(cmd);
  const argsOut = sh ? a.map(q) : a;
  const r = spawnSync(cmd, argsOut, { encoding: 'utf8', shell: sh, timeout: opts.timeout ?? 15000, ...opts });
  return r.status === 0 ? (r.stdout || '').trim() : null;
};
const runLive = (cmd, a = [], opts = {}) => {
  const sh = opts.shell ?? needsShell(cmd);
  const argsOut = sh ? a.map(q) : a;
  return spawnSync(cmd, argsOut, { encoding: 'utf8', shell: sh, stdio: 'pipe', timeout: opts.timeout ?? 600000, ...opts });
};
const has = (c) => run(process.platform === 'win32' ? 'where' : 'which', [c]) !== null;
const firstLine = (s) => (s ? s.split(/\r?\n/)[0] : null);

// Resolve workspace root: PV_ROOT, cwd if it holds tools/ or setup.ps1, else walk up from script
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
function findRoot() {
  if (process.env.PV_ROOT) return path.resolve(process.env.PV_ROOT);
  let cur = process.cwd();
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(cur, 'tools')) || fs.existsSync(path.join(cur, 'setup.ps1'))) return cur;
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return process.cwd();
}

const root = findRoot();
const toolsDir = path.join(root, 'tools');
const pyExe = process.platform === 'win32'
  ? path.join(toolsDir, 'venv', 'Scripts', 'python.exe')
  : path.join(toolsDir, 'venv', 'bin', 'python');
const localBin = [
  path.join(toolsDir, 'ffmpeg', 'bin'),
  path.join(toolsDir, 'venv', process.platform === 'win32' ? 'Scripts' : 'bin'),
  path.join(toolsDir, 'hyperframes', 'node_modules', '.bin'),
];
const basePath = process.env.PATH || '';
process.env.PATH = [...localBin, basePath].join(path.delimiter);
process.env.XDG_CACHE_HOME = process.env.XDG_CACHE_HOME || path.join(toolsDir, 'cache');
process.env.UV_CACHE_DIR = process.env.UV_CACHE_DIR || path.join(toolsDir, 'cache', 'uv'); // a project-local cache avoids locked or read-only global caches

function probeTools() {
  const chromeCandidates = [
    process.env.CHROME,
    path.join(os.homedir(), '.cache', 'hyperframes', 'chrome'),
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);

  const ytDlpConf = path.join(toolsDir, 'yt-dlp.conf');
  return {
    node: process.version,
    uv: firstLine(run('uv', ['--version'])),
    ffmpeg: firstLine(run('ffmpeg', ['-version'])),
    ffprobe: firstLine(run('ffprobe', ['-version'])),
    hyperframes: firstLine(run('hyperframes', ['--version'])) || firstLine(run('npx', ['--no-install', 'hyperframes', '--version'])),
    whisper: has('whisper') ? 'whisper (python)' : has('whisper-cli') ? 'whisper.cpp' : null,
    ytDlp: firstLine(run('yt-dlp', ['--version'])),
    ytDlpConf: fs.existsSync(ytDlpConf) ? ytDlpConf : null,
    python: firstLine(run(fs.existsSync(pyExe) ? pyExe : 'python', ['--version'])),
    edgeTts: run(fs.existsSync(pyExe) ? pyExe : 'python', ['-m', 'edge_tts', '--help']) !== null ? 'installed' : null,
    pdfLibs: run(fs.existsSync(pyExe) ? pyExe : 'python', ['-c', 'import pypdf, PIL']) !== null ? 'installed' : null,
    chrome: chromeCandidates.find((p) => fs.existsSync(p)) ?? (run('hyperframes', ['browser', 'path']) || null),
  };
}

// ---- hardware
const ramGB = os.totalmem() / 2 ** 30;
const freeGB = os.freemem() / 2 ** 30;
const cores = os.cpus().length;
const cpu = os.cpus()[0]?.model?.trim() ?? 'unknown';
let gpu = null;
const smi = run('nvidia-smi', ['--query-gpu=name,memory.total', '--format=csv,noheader,nounits']);
if (smi) {
  const [name, mem] = firstLine(smi).split(',').map((s) => s.trim());
  gpu = { name, vramGB: Math.round((Number(mem) / 1024) * 10) / 10 };
}
let diskFreeGB = null;
try {
  const s = fs.statfsSync(root);
  diskFreeGB = Math.round(((s.bavail * s.bsize) / 2 ** 30) * 10) / 10;
} catch {}

let tools = probeTools();
const fixes = [];
const fixErrors = [];

function logFix(step, ok, detail) {
  if (ok) fixes.push({ step, detail });
  else fixErrors.push({ step, detail });
  if (!asJson) console.log(`${ok ? 'FIXED' : 'FAIL '}  ${step}: ${detail}`);
}

// ---- self-healing (--fix)
if (doFix) {
  fs.mkdirSync(toolsDir, { recursive: true });

  // 1. FFmpeg / ffprobe (portable on Windows)
  if ((!tools.ffmpeg || !tools.ffprobe) && process.platform === 'win32') {
    const ffBin = path.join(toolsDir, 'ffmpeg', 'bin');
    const psCmd = [
      "$ErrorActionPreference='Stop'",
      "$ProgressPreference='SilentlyContinue'",
      `$zip=Join-Path $env:TEMP 'ffmpeg-release-essentials.zip'`,
      `$x=Join-Path $env:TEMP 'ffmpeg-extract'`,
      "Invoke-WebRequest 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip' -OutFile $zip",
      "Remove-Item -Recurse -Force $x -ErrorAction SilentlyContinue",
      "Expand-Archive $zip $x",
      `New-Item -ItemType Directory -Force '${ffBin.replace(/'/g, "''")}' | Out-Null`,
      `Copy-Item "$x\\*\\bin\\*" '${ffBin.replace(/'/g, "''")}' -Force`,
      "Remove-Item -Recurse -Force $x,$zip -ErrorAction SilentlyContinue",
    ].join('; ');
    let r = runLive('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psCmd]);
    if (r.status !== 0) r = runLive('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psCmd]); // one retry: a dropped download leaves a partial zip
    logFix('ffmpeg', r.status === 0 && fs.existsSync(path.join(ffBin, 'ffmpeg.exe')), r.status === 0 ? `installed to ${ffBin}` : (r.stderr || r.stdout || r.error?.message || ('exit ' + r.status + (r.signal ? ' ' + r.signal : ''))).slice(-300));
  } else if ((!tools.ffmpeg || !tools.ffprobe) && process.platform === 'darwin' && has('brew')) {
    const r = runLive('brew', ['install', 'ffmpeg']);
    logFix('ffmpeg', r.status === 0, r.status === 0 ? 'installed with Homebrew' : (r.stderr || 'brew install ffmpeg failed').slice(-300));
  } else if ((!tools.ffmpeg || !tools.ffprobe) && process.platform === 'linux' && ['x64', 'arm64'].includes(process.arch)) {
    // static build into tools/ffmpeg/bin (no root needed; needs curl + xz)
    const ffBin = path.join(toolsDir, 'ffmpeg', 'bin'); fs.mkdirSync(ffBin, { recursive: true });
    const arch = process.arch === 'x64' ? 'amd64' : 'arm64';
    const sh = `cd "${toolsDir}" && curl -fL -o ff.tar.xz https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-${arch}-static.tar.xz && tar -xJf ff.tar.xz && cp ffmpeg-*-static/ffmpeg ffmpeg-*-static/ffprobe "${ffBin}/" && rm -rf ff.tar.xz ffmpeg-*-static`;
    const r = runLive('sh', ['-c', sh]);
    logFix('ffmpeg', r.status === 0 && fs.existsSync(path.join(ffBin, 'ffmpeg')), r.status === 0 ? `installed to ${ffBin}` : 'download failed; install ffmpeg with your package manager (apt install ffmpeg)');
  } else if (!tools.ffmpeg || !tools.ffprobe) {
    logFix('ffmpeg', false, 'install ffmpeg with your package manager (brew install ffmpeg / apt install ffmpeg)');
  }

  // 2. Python venv via uv
  if (!fs.existsSync(pyExe)) {
    let made = false;
    if (tools.uv) {
      const env = { ...process.env, UV_PYTHON_INSTALL_DIR: path.join(toolsDir, 'python') };
      const r = runLive('uv', ['venv', path.join(toolsDir, 'venv'), '--python', '3.12', '--managed-python'], { env });
      made = r.status === 0 && fs.existsSync(pyExe);
      if (made) logFix('python-venv', true, `created ${path.join(toolsDir, 'venv')}`);
      else console.log(`uv venv failed (${(r.stderr || '').trim().split('\n').pop()}); trying system Python`);
    }
    if (!made) {
      const sysPy = ['python3', 'python', 'py'].find((c) => run(c, ['--version']) !== null);
      if (sysPy) {
        const r = runLive(sysPy, ['-m', 'venv', path.join(toolsDir, 'venv')]);
        logFix('python-venv', r.status === 0 && fs.existsSync(pyExe), r.status === 0 ? `created ${path.join(toolsDir, 'venv')} with ${sysPy}` : (r.stderr || 'venv failed').slice(-300));
      } else logFix('python-venv', false, 'no working uv and no python found; install Python 3.10+ (python.org) or uv (https://docs.astral.sh/uv/)');
    }
  }

  tools = probeTools(); // re-probe: the venv python may differ from the system one probed earlier

  // 3. Python packages (uv pip if uv exists, else the venv's pip). Whisper only with --with-whisper.
  if (fs.existsSync(pyExe)) {
    const needPkgs = [];
    if (withWhisper && !tools.whisper) needPkgs.push('openai-whisper');
    if (!tools.ytDlp) needPkgs.push('yt-dlp[default]');
    if (!tools.edgeTts) needPkgs.push('edge-tts');
    if (!tools.pdfLibs) needPkgs.push('pypdf', 'pillow');
    if (needPkgs.length) {
      const viaPip = () => runLive(pyExe, ['-m', 'pip', 'install', '--quiet', ...needPkgs]);
      const pip = (extra = []) => { if (!tools.uv) return viaPip(); const u = runLive('uv', ['pip', 'install', '--python', pyExe, ...extra, ...needPkgs]); return u.status === 0 ? u : viaPip(); };
      let r = withWhisper && !tools.whisper && gpu && tools.uv ? pip(['--torch-backend', 'cu126']) : pip();
      if (r.status !== 0 && withWhisper && gpu && tools.uv) r = pip(); // CPU torch fallback
      logFix('python-packages', r.status === 0, r.status === 0 ? `installed ${needPkgs.join(', ')}` : (r.stderr || r.stdout || 'pip install failed').slice(-300));
    }
  }

  // 4. yt-dlp.conf (--js-runtimes node)
  if (!tools.ytDlpConf) {
    const confPath = path.join(toolsDir, 'yt-dlp.conf');
    fs.writeFileSync(confPath, '--js-runtimes node\n', 'ascii');
    logFix('yt-dlp.conf', true, `created ${confPath}`);
  }

  // 5. HyperFrames CLI
  if (!tools.hyperframes) {
    const hfDir = path.join(toolsDir, 'hyperframes');
    fs.mkdirSync(hfDir, { recursive: true });
    const r = runLive('npm', ['install', '--prefix', hfDir, 'hyperframes@0.9.0', '--no-fund', '--no-audit']);
    logFix('hyperframes', r.status === 0, r.status === 0 ? `installed hyperframes@0.9.0 in ${hfDir}` : (r.stderr || r.stdout || 'npm install failed').slice(-300));
  }

  // 6. Chrome for rendering and screen capture (HyperFrames downloads its own headless Chrome, about 150 MB)
  if (!tools.chrome && tools.hyperframes) {
    const r = runLive('hyperframes', ['browser', 'ensure']);
    logFix('chrome', r.status === 0, r.status === 0 ? 'Chrome ready' : (r.stderr || r.stdout || 'hyperframes browser ensure failed').slice(-300));
  }

  // Re-probe after repairs
  tools = probeTools();
}

// ---- nvenc probe (detect driver mismatch so renders auto-fallback to libx264)
let nvencOk = false;
if (tools.ffmpeg && gpu) {
  nvencOk = run('ffmpeg', ['-hide_banner', '-loglevel', 'quiet', '-f', 'lavfi', '-i', 'color=s=256x256:d=0.1', '-c:v', 'h264_nvenc', '-f', 'null', '-']) !== null;
}

// ---- profile
// Chrome workers use roughly 0.3 GB each; leave 2 GB for the OS and the editor.
const workers = Math.max(1, Math.min(cores - 2, Math.floor((ramGB - 2) / 0.6), 8));
let profile;
if (ramGB < 6 || cores < 4) {
  profile = { name: 'draft', canvas: '720p', fps: 24, quality: 'draft', maxFormats: ['9:16', '16:9'], note: 'Low-spec PC: 720p draft only. Renders will be slow; close other apps first.' };
} else if (ramGB < 12 || (cores < 6 && !gpu)) {
  profile = { name: 'standard-lite', canvas: '1080p', fps: 30, quality: 'looks', maxFormats: ['9:16', '16:9', '1:1'], note: 'Try 1080p. If a render runs out of memory or takes more than ~15x the video length, drop to 720p.' };
} else if (ramGB >= 24 && cores >= 12 && gpu && gpu.vramGB >= 8) {
  profile = { name: 'high', canvas: '4k-capable', fps: 30, quality: 'delivery', maxFormats: ['9:16', '16:9', '1:1'], note: '1080p is the default; 4K is possible. Render one 4K file at a time.' };
} else {
  profile = { name: 'standard', canvas: '1080p', fps: 30, quality: 'looks', maxFormats: ['9:16', '16:9', '1:1'], note: '1080p at 30 fps. 4K not recommended.' };
}
profile.workers = workers;
profile.encoder = nvencOk ? 'h264_nvenc' : 'libx264';
profile.whisperDevice = gpu && gpu.vramGB >= 3 ? 'cuda' : 'cpu';
profile.fallbackLadder = profile.canvas === '720p' ? ['720p'] : ['1080p', '720p'];

const missing = [];
if (!tools.ffmpeg) missing.push('ffmpeg');
if (!tools.ffprobe) missing.push('ffprobe');
if (!tools.hyperframes) missing.push('hyperframes (run preflight.mjs --fix or setup.ps1)');
if (!tools.chrome) missing.push('Chrome (HyperFrames installs its own on first render)');
if (!tools.whisper) missing.push('whisper (optional: only to time your own voice recordings; install with --fix --with-whisper)');
if (!tools.pdfLibs) missing.push('pypdf + pillow (needed to pull screenshots out of PDFs; run preflight.mjs --fix)');
if (!tools.edgeTts) missing.push('edge-tts (optional: free voices; run preflight.mjs --fix)');
if (diskFreeGB !== null && diskFreeGB < 5) missing.push('free disk below 5 GB');
if (freeGB < 3) missing.push(`only ${freeGB.toFixed(1)} GB RAM free right now: close other apps before rendering`);

const report = {
  hardware: { cpu, cores, ramGB: Math.round(ramGB * 10) / 10, freeRamGB: Math.round(freeGB * 10) / 10, gpu, diskFreeGB },
  tools,
  profile,
  missing,
  ...(doFix ? { fixes, fixErrors } : {}),
};

if (outFile) {
  fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
}
if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`PC:      ${cpu} | ${cores} cores | ${report.hardware.ramGB} GB RAM (${report.hardware.freeRamGB} free) | GPU: ${gpu ? `${gpu.name} ${gpu.vramGB} GB` : 'none'} | disk free: ${diskFreeGB ?? '?'} GB`);
  console.log(`Profile: ${profile.name} -> ${profile.canvas} @ ${profile.fps} fps, quality ${profile.quality}, ${workers} render workers, encoder ${profile.encoder}, whisper ${profile.whisperDevice}`);
  console.log(`Advice:  ${profile.note}`);
  console.log(`Tools:   ` + Object.entries(tools).map(([k, v]) => `${k}=${v ? 'ok' : 'MISSING'}`).join('  '));
  if (missing.length) console.log(`Missing: ${missing.join('; ')}`);
}
if (fixErrors.length) process.exit(1);
