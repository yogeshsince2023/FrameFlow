#!/usr/bin/env node
// Render every ratio built by build_video.mjs, normalise loudness, make thumbnail + captions.srt, run QC.
//   node render_all.mjs <videoDir> [--lang en] [--render render] [--only 9x16,1x1] [--workers 8] [--quality looks] [--fps 30]
//        [--thumb 5.2] [--lufs -14.5] [--keep-raw]
// Output: <videoDir>/exports/<lang>-<ratio>/{final.mp4, captions.srt, thumbnail.jpg}
// Each ratio is rendered one after the other (one Chrome render at a time keeps small PCs alive).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [dir, ...rest] = process.argv.slice(2);
if (!dir) { console.error('usage: render_all.mjs <videoDir> [--lang en] [--only 9x16,1x1]'); process.exit(1); }
const flag = (n, d) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : d; };
const root = path.resolve(dir);
const lang = flag('--lang', 'en'), rdir = flag('--render', 'render');
const only = flag('--only') ? flag('--only').split(',') : null;
const q = flag('--quality', 'looks'), fps = flag('--fps', '30'), workers = flag('--workers', '8');
const win = process.platform === 'win32';

// put the project's local tools on PATH (walk up to find tools/)
let cur = root;
for (let i = 0; i < 8; i++) {
  const t = path.join(cur, 'tools');
  if (fs.existsSync(t)) {
    const bins = [path.join(t, 'ffmpeg', 'bin'), path.join(t, 'venv', win ? 'Scripts' : 'bin'), path.join(t, 'hyperframes', 'node_modules', '.bin')].filter(fs.existsSync);
    process.env.PATH = [...bins, process.env.PATH].join(path.delimiter); break;
  }
  const up = path.dirname(cur); if (up === cur) break; cur = up;
}
const run = (c, a, o = {}) => { const sh = win && c === 'hyperframes'; return spawnSync(c, sh ? a.map((x) => `"${x}"`) : a, { encoding: 'utf8', shell: sh, maxBuffer: 1 << 28, ...o }); }; // .cmd shim needs a shell; quote for spaces
process.noDeprecation = true;

const base = path.join(root, rdir);
const ratios = fs.readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(base, d.name, 'index.html'))).map((d) => d.name)
  .filter((r) => !only || only.includes(r));
if (!ratios.length) { console.error(`no built ratios in ${base}. Run build_video.mjs first.`); process.exit(1); }

for (const r of ratios) {
  const proj = path.join(base, r);
  const out = path.join(root, 'exports', `${lang}-${r}`);
  fs.mkdirSync(out, { recursive: true });
  const html = fs.readFileSync(path.join(proj, 'index.html'), 'utf8');
  const W = html.match(/data-width="(\d+)"/)?.[1], H = html.match(/data-height="(\d+)"/)?.[1];
  const raw = path.join(out, 'raw.mp4'), fin = path.join(out, 'final.mp4');
  console.log(`== ${r} (${W}x${H}) render`);
  const t0 = Date.now();
  const rr = run('hyperframes', ['render', '.', '-o', raw, '--quality', q, '--fps', fps, '--workers', workers], { cwd: proj, stdio: ['ignore', 'ignore', 'pipe'] });
  if (rr.status !== 0 || !fs.existsSync(raw)) { console.error(`render failed for ${r}:\n${(rr.stderr || '').slice(-500)}\nTry --workers 2, or build with --short 720.`); process.exitCode = 1; continue; }
  console.log(`   rendered in ${((Date.now() - t0) / 1000).toFixed(0)}s; loudnorm`);
  const ln = run('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-c:v', 'copy', '-af', `loudnorm=I=${flag('--lufs', -14.5)}:TP=-2:LRA=9`, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', fin]);
  if (ln.status !== 0) { console.error('loudnorm failed:', ln.stderr.slice(-300)); process.exitCode = 1; continue; }
  if (!rest.includes('--keep-raw')) fs.rmSync(raw, { force: true });
  run('ffmpeg', ['-v', 'error', '-y', '-ss', flag('--thumb', 5.2), '-i', fin, '-frames:v', '1', '-q:v', '2', path.join(out, 'thumbnail.jpg')]);
  // captions.srt from the generated .cap elements
  const ts = (x) => { x = +x; const h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60), s = x % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(Math.floor(s)).padStart(2, '0')},${String(Math.round((s % 1) * 1000)).padStart(3, '0')}`; };
  const caps = [...html.matchAll(/data-t0="([\d.]+)" data-t1="([\d.]+)"><span>(.*?)<\/span>/g)];
  fs.writeFileSync(path.join(out, 'captions.srt'), caps.map((c, i) => `${i + 1}\n${ts(c[1])} --> ${ts(c[2])}\n${c[3].replace(/&amp;/g, '&').replace(/&lt;/g, '<')}\n`).join('\n'));
  const qc = run(process.execPath, [path.join(here, 'qc_video.mjs'), fin, '--size', `${W}x${H}`, '--fps', fps]);
  console.log(qc.stdout.split('\n').filter((l) => /^(WARN|FAIL)|loudness|true peak/.test(l)).map((l) => '   ' + l).join('\n'));
  console.log(`   -> ${out}`);
}
