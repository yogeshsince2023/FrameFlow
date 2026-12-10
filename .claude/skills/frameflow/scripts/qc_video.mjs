#!/usr/bin/env node
// Technical check of a finished video. Exit code 1 if any FAIL.
// Usage: node qc_video.mjs <file> [--size 1920x1080 | --width 1080 --height 1920 --fps 30 --duration 30 --tol 0.6 --lufs -14]
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (n, d = null) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
if (flag('--size')) { const [w, h] = flag('--size').split('x'); args.push('--width', w, '--height', h); } // --size 1920x1080 = --width 1920 --height 1080
const file = args.find((a) => !a.startsWith('--') && !['--size', '--width', '--height', '--fps', '--duration', '--tol', '--lufs'].some((f) => flag(f) === a));
if (!file || !fs.existsSync(file)) { console.error('usage: qc_video.mjs <file> [--width W --height H --fps F --duration S --lufs -14]'); process.exit(1); }
const sh = (c, a) => spawnSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 28 });

const p = JSON.parse(sh('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout);
const v = p.streams.find((s) => s.codec_type === 'video');
const a = p.streams.find((s) => s.codec_type === 'audio');
const dur = Number(p.format.duration);
const [fn, fd] = v.r_frame_rate.split('/').map(Number);
const fps = fn / (fd || 1);
const rows = [];
const add = (level, name, detail) => rows.push({ level, name, detail });

add(v.codec_name === 'h264' && v.pix_fmt === 'yuv420p' ? 'PASS' : 'WARN', 'codec', `${v.codec_name} ${v.pix_fmt} (h264 + yuv420p plays everywhere)`);
if (flag('--width')) add(v.width === +flag('--width') && v.height === +flag('--height') ? 'PASS' : 'FAIL', 'size', `${v.width}x${v.height}, wanted ${flag('--width')}x${flag('--height')}`);
else add('PASS', 'size', `${v.width}x${v.height}`);
if (flag('--fps')) add(Math.abs(fps - +flag('--fps')) < 0.05 ? 'PASS' : 'FAIL', 'fps', `${fps.toFixed(2)}, wanted ${flag('--fps')}`);
if (flag('--duration')) add(Math.abs(dur - +flag('--duration')) <= +flag('--tol', 0.6) ? 'PASS' : 'FAIL', 'duration', `${dur.toFixed(2)}s, wanted ${flag('--duration')}s`);
else add('PASS', 'duration', `${dur.toFixed(2)}s`);

if (!a) add('FAIL', 'audio', 'no audio track');
else {
  add(a.codec_name === 'aac' ? 'PASS' : 'WARN', 'audio codec', a.codec_name);
  const ln = sh('ffmpeg', ['-hide_banner', '-i', file, '-af', 'loudnorm=print_format=json', '-vn', '-f', 'null', '-']);
  const m = ln.stderr.match(/\{[\s\S]*?"target_offset"[\s\S]*?\}/);
  if (m) {
    const j = JSON.parse(m[0]);
    const target = +flag('--lufs', -14);
    const lufs = +j.input_i, tp = +j.input_tp;
    add(Math.abs(lufs - target) <= 2 ? 'PASS' : 'WARN', 'loudness', `${lufs} LUFS (target ${target} +-2)`);
    add(tp <= -1 ? 'PASS' : 'WARN', 'true peak', `${tp} dBTP (keep <= -1)`);
    if (lufs < -60) add('FAIL', 'audio content', 'audio is silent');
  }
  const sil = sh('ffmpeg', ['-hide_banner', '-i', file, '-af', 'silencedetect=noise=-45dB:d=1.5', '-vn', '-f', 'null', '-']);
  const ss = [...sil.stderr.matchAll(/silence_start: ([\d.]+)/g)].map((x) => +x[1]);
  add(ss.length === 0 ? 'PASS' : 'WARN', 'silence', ss.length ? `silent 1.5s+ at ${ss.map((t) => t.toFixed(1) + 's').join(', ')}` : 'no long silences');
}

const bl = sh('ffmpeg', ['-hide_banner', '-i', file, '-vf', 'blackdetect=d=0.25:pic_th=0.98', '-an', '-f', 'null', '-']);
const blk = [...bl.stderr.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((x) => [+x[1], +x[2]]);
add(blk.length === 0 ? 'PASS' : 'WARN', 'black frames', blk.length ? blk.map(([s, e]) => `${s.toFixed(1)}-${e.toFixed(1)}s`).join(', ') : 'none');
const fr = sh('ffmpeg', ['-hide_banner', '-i', file, '-vf', 'freezedetect=n=-55dB:d=2', '-an', '-f', 'null', '-']);
const frz = [...fr.stderr.matchAll(/freeze_start: ([\d.]+)/g)].map((x) => +x[1]);
add(frz.length === 0 ? 'PASS' : 'WARN', 'frozen picture', frz.length ? `still for 2s+ at ${frz.map((t) => t.toFixed(1) + 's').join(', ')} (something should always move)` : 'none');

const w = Math.max(...rows.map((r) => r.name.length));
for (const r of rows) console.log(`${r.level.padEnd(4)}  ${r.name.padEnd(w)}  ${r.detail}`);
process.exit(rows.some((r) => r.level === 'FAIL') ? 1 : 0);
