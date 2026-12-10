#!/usr/bin/env node
// Measures a reference video so its STYLE can be copied: size, fps, cuts, pace, loudness,
// plus one frame per shot and a contact sheet to look at.
// Usage: node analyze_reference.mjs <video> --out <dir> [--scene 0.25] [--max-shots 30]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const input = args.find((a) => !a.startsWith('--') && ![flag('--out'), flag('--scene'), flag('--max-shots')].includes(a));
const outDir = path.resolve(flag('--out', 'reference-analysis'));
const sceneThr = Number(flag('--scene', 0.25));
const maxShots = Number(flag('--max-shots', 30));
if (!input || !fs.existsSync(input)) { console.error('usage: analyze_reference.mjs <video> --out <dir>'); process.exit(1); }

const sh = (cmd, a) => spawnSync(cmd, a, { encoding: 'utf8', maxBuffer: 1 << 28 });
fs.mkdirSync(path.join(outDir, 'frames'), { recursive: true });

const probe = JSON.parse(sh('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', input]).stdout);
const v = probe.streams.find((s) => s.codec_type === 'video');
const a = probe.streams.find((s) => s.codec_type === 'audio');
const [fn, fd] = v.r_frame_rate.split('/').map(Number);
const fps = Math.round((fn / (fd || 1)) * 100) / 100;
const duration = Number(probe.format.duration);

// cut detection
const sc = sh('ffmpeg', ['-hide_banner', '-i', input, '-vf', `select='gt(scene,${sceneThr})',showinfo`, '-an', '-f', 'null', '-']);
const cuts = [...sc.stderr.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1])).filter((t) => t > 0.2 && t < duration - 0.2);
const bounds = [0, ...cuts, duration];
const shots = bounds.slice(0, -1).map((s, i) => ({ n: i + 1, start: +s.toFixed(2), end: +bounds[i + 1].toFixed(2), len: +(bounds[i + 1] - s).toFixed(2) }));

// loudness
let loudness = null;
if (a) {
  const ln = sh('ffmpeg', ['-hide_banner', '-i', input, '-af', 'loudnorm=print_format=json', '-vn', '-f', 'null', '-']);
  const m = ln.stderr.match(/\{[\s\S]*?"target_offset"[\s\S]*?\}/);
  if (m) { try { const j = JSON.parse(m[0]); loudness = { lufs: +j.input_i, truePeak: +j.input_tp, range: +j.input_lra }; } catch {} }
}

// one frame per shot (cap), mid-shot
const pick = shots.length > maxShots ? shots.filter((_, i) => i % Math.ceil(shots.length / maxShots) === 0) : shots;
pick.forEach((s, i) => {
  const t = s.start + Math.min(s.len / 2, 1.0);
  sh('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(t), '-i', input, '-frames:v', '1', '-vf', 'scale=480:-2', path.join(outDir, 'frames', `shot-${String(i + 1).padStart(2, '0')}.jpg`)]);
});
const cols = Math.min(6, pick.length);
const rows = Math.ceil(pick.length / cols);
sh('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(outDir, 'frames', 'shot-%02d.jpg'), '-vf', `tile=${cols}x${rows}:padding=6:color=black`, '-frames:v', '1', path.join(outDir, 'sheet.jpg')]);

const lens = shots.map((s) => s.len).sort((x, y) => x - y);
const median = lens[Math.floor(lens.length / 2)];
const report = {
  file: path.basename(input),
  width: v.width, height: v.height,
  ratio: v.width > v.height ? '16:9' : v.width < v.height ? '9:16' : '1:1',
  fps, duration: +duration.toFixed(2), hasAudio: !!a, loudness,
  shotCount: shots.length,
  cutsPerMinute: +((cuts.length / duration) * 60).toFixed(1),
  medianShotSec: median,
  pace: median < 1.5 ? 'fast' : median < 3 ? 'medium' : 'slow',
  shots,
  nextStep: 'Open sheet.jpg and write style-spec.md: palette roles, fonts, text entrance, transitions, camera moves, shot rhythm. Mark measured vs guessed.',
};
fs.writeFileSync(path.join(outDir, 'reference.json'), JSON.stringify(report, null, 2));
console.log(`${report.file}: ${report.width}x${report.height} ${fps}fps ${report.duration}s | ${report.shotCount} shots, median ${median}s (${report.pace}), ${report.cutsPerMinute} cuts/min` + (loudness ? ` | ${loudness.lufs} LUFS` : ''));
console.log(`sheet: ${path.join(outDir, 'sheet.jpg')}`);
