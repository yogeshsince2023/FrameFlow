#!/usr/bin/env node
// Optional 3D layer: render 3D device mockups / screen grids / logo emblem with Blender, then encode to a video layer.
//   node blender.mjs detect
//   node blender.mjs render --mode phone|laptop|grid|logo --image shot.png [--image b.png ...] --out build/assets/3d-phone
//        [--frames 150] [--fps 30] [--res 1920x1080] [--accent F6B817] [--preview]
// Output: <out>/frames/f_####.png (transparent), <out>/layer.webm (VP9 + alpha) and <out>/layer.mp4 (opaque, dark bg).
// Blender is free (blender.org). Set BLENDER_PATH if it is not found. Nothing here is needed for the default pipeline.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [cmd, ...rest] = process.argv.slice(2);
const flag = (n, d = null) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : d; };
const all = (n) => rest.flatMap((a, i) => (a === n ? [rest[i + 1]] : []));

function findBlender() {
  const cands = [process.env.BLENDER_PATH];
  if (process.platform === 'win32') {
    for (const base of ['C:\\Program Files\\Blender Foundation', 'C:\\Program Files (x86)\\Blender Foundation']) {
      try { for (const d of fs.readdirSync(base).sort().reverse()) cands.push(path.join(base, d, 'blender.exe')); } catch {}
    }
  } else if (process.platform === 'darwin') cands.push('/Applications/Blender.app/Contents/MacOS/Blender');
  else cands.push('/usr/bin/blender', '/snap/bin/blender', '/usr/local/bin/blender');
  for (const c of cands) if (c && fs.existsSync(c)) return c;
  const w = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['blender'], { encoding: 'utf8' });
  return w.status === 0 ? w.stdout.split(/\r?\n/)[0].trim() : null;
}

if (cmd === 'detect') {
  const b = findBlender();
  if (!b) { console.log('Blender not found. Install from blender.org (free) or set BLENDER_PATH. The skill still works without it.'); process.exit(2); }
  const v = spawnSync(b, ['--version'], { encoding: 'utf8' }).stdout.split(/\r?\n/)[0];
  console.log(`${v}\n${b}`);
} else if (cmd === 'render') {
  const b = findBlender();
  if (!b) { console.error('Blender not found (node blender.mjs detect). Skip the 3D layer or install Blender.'); process.exit(2); }
  const out = path.resolve(flag('--out', '3d-layer'));
  const frames = path.join(out, 'frames');
  fs.mkdirSync(frames, { recursive: true });
  const fps = flag('--fps', '30');
  const imgs = all('--image').flatMap((i) => ['--image', path.resolve(i)]);
  const args = ['-b', '-P', path.join(here, '..', 'assets', 'blender', 'scene3d.py'), '--', '--mode', flag('--mode', 'phone'), ...imgs,
    '--out', frames, '--frames', flag('--frames', rest.includes('--preview') ? '30' : '150'), '--fps', fps,
    '--res', flag('--res', rest.includes('--preview') ? '960x540' : '1920x1080'), '--accent', flag('--accent', 'F6B817')];
  console.log('blender', args.join(' '));
  const r = spawnSync(b, args, { stdio: 'inherit' });
  if (r.status !== 0) { console.error('Blender render failed'); process.exit(1); }
  const png = path.join(frames, 'f_%04d.png');
  const enc = (a) => spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', fps, '-i', png, ...a], { stdio: 'inherit' });
  enc(['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '28', path.join(out, 'layer.webm')]);
  enc(['-vf', 'format=yuv420p', '-c:v', 'libx264', '-crf', '16', path.join(out, 'layer.mp4')]);
  console.log('done', out);
} else {
  console.log('usage: blender.mjs detect | render --mode phone|laptop|grid|logo --image a.png --out dir [--preview]');
}
