#!/usr/bin/env node
// Measures how much the picture moves. Mean frame difference per second (0-255 scale, 10 fps sampling, 480 px wide).
// Usage: node motion_score.mjs <video> [--min 1.2] [--csv out.csv]
// Reports the average, the quietest 1 s windows and how many seconds fall under --min (default 1.2).
// Rule of thumb from the first FrameFlow demos: under ~1.2 reads as "static slideshow", 3+ reads as lively.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const file = args.find((a) => !a.startsWith('--') && a !== flag('--min') && a !== flag('--csv'));
if (!file || !fs.existsSync(file)) { console.error('usage: motion_score.mjs <video> [--min 1.2] [--csv out.csv]'); process.exit(1); }
const min = Number(flag('--min', 1.2));

const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-an', '-vf',
  'fps=10,scale=480:-2,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-',
  '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
const vals = [...(r.stdout || '').matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1])).slice(1); // first diff is vs itself
if (!vals.length) { console.error('no frames measured', (r.stderr || '').slice(0, 300)); process.exit(1); }

const secs = [];
for (let i = 0; i + 10 <= vals.length; i += 10) secs.push(vals.slice(i, i + 10).reduce((a, b) => a + b, 0) / 10);
const avg = secs.reduce((a, b) => a + b, 0) / secs.length;
const low = secs.map((v, i) => ({ s: i, v })).filter((x) => x.v < min);
const worst = [...secs.map((v, i) => ({ s: i, v }))].sort((a, b) => a.v - b.v).slice(0, 5);
console.log(`motion  avg ${avg.toFixed(2)}  | seconds under ${min}: ${low.length}/${secs.length}  | quietest: ${worst.map((w) => `${w.s}s=${w.v.toFixed(2)}`).join(', ')}`);
if (flag('--csv')) fs.writeFileSync(flag('--csv'), secs.map((v, i) => `${i},${v.toFixed(3)}`).join('\n'));
