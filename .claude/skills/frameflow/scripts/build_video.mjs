#!/usr/bin/env node
// Turns a video's build/template.html + audio/timeline.json into render-ready HyperFrames projects.
//   node build_video.mjs <videoDir> [--ratio youtube,reels,instagram-feed,1080x1350] [--list] [--short 1080] [--crop 1300] [--offset 0.3] [--tail 2.4] [--bpm 120] [--audio audio-alt] [--render render-alt]
// Reads:  <videoDir>/audio/timeline.json (voice.mjs), audio/voice.wav, audio/music.wav (optional)
//         <videoDir>/build/template.html, build/groups.json, build/sfx.json, build/assets/*
// Writes: <videoDir>/render/<ratio>/{index.html, assets/, hyperframes.json, ...}
// Why: when the voice changes (new engine, new pace) every scene re-times itself from the new timeline.
//   groups.json : { "G1": {"lines":[0,1]}, "G3": {"lines":[2]}, ... }  scene groups in order, bound to voice lines
//   sfx.json    : [ {"name":"whoosh","at":"G3","off":-0.1,"vol":0.5}, {"name":"pop","at":"L2","off":1.0}, {"name":"hit","at":"T","off":57.5} ]
//                 at = group id (its start) | L<i> (voice line i start) | T (absolute seconds)
// Template tokens: {{W}} {{H}} {{ORI}} {{TOTAL}} {{start:G3}} {{dur:G3}} {{track:G3}} {{CAPS}} {{AUDIO}} and  /*__TLN__*/null
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const skill = path.resolve(here, '..');
const [dir, ...rest] = process.argv.slice(2);
if (!dir) { console.error('usage: build_video.mjs <videoDir> [--ratio youtube,reels | 4:5 | 1080x1350] [--list]'); process.exit(1); }
const flag = (n, d) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : d; };
const root = path.resolve(dir);
// --ratio takes platform names (reels, youtube, instagram-feed ...), ratios (16:9, 4x5, 21:9) or exact pixels (1080x1350), comma separated
const PRESETS = JSON.parse(fs.readFileSync(path.join(skill, 'assets/presets.json'), 'utf8'));
if (dir === '--list' || rest.includes('--list')) { for (const [k, v] of Object.entries(PRESETS)) if (!k.startsWith('_')) console.log(`${k.padEnd(18)} ${v.ratio.padEnd(5)} ${v.label}`); process.exit(0); }
const even = (n) => Math.round(n / 2) * 2;
function resolveRatio(spec) {
  spec = spec.trim().toLowerCase();
  const pre = PRESETS[spec]; if (pre) spec = pre.ratio;
  const m = spec.match(/^(\d+(?:\.\d+)?)\s*[x:]\s*(\d+(?:\.\d+)?)$/);
  if (!m) { console.error(`unknown ratio "${spec}". Platforms: ${Object.keys(PRESETS).filter((k) => k[0] !== '_').join(', ')}; or 16:9, 4:5, 1080x1350`); process.exit(1); }
  const a = +m[1], b = +m[2];
  if (a >= 300 && b >= 300) return { label: `${a}x${b}`, W: even(a), H: even(b) }; // exact pixels
  const short = Number(flag('--short', 1080)); // 720 for draft-profile PCs
  const label = `${String(a).replace('.', '_')}x${String(b).replace('.', '_')}`;
  return a >= b ? { label, W: even(short * a / b), H: short } : { label, W: short, H: even(short * b / a) };
}
// stage (authored 1920x1080) -> canvas. Wide canvases show the whole stage; tall/square ones crop to the central 1300 px,
// centre it, put the brand lockup above and captions below. Values land in CSS variables the template reads.
function layout(W, H) {
  const ar = W / H;
  if (ar >= 1.5) { const s = Math.min(W / 1920, H / 1080); return { ori: 'land', css: `--ss:${s.toFixed(4)};--tx:${((W - 1920 * s) / 2).toFixed(1)}px;--ty:${((H - 1080 * s) / 2).toFixed(1)}px;--ls:${Math.max(0.55, s).toFixed(3)}` }; }
  const s = Math.min(W / Number(flag('--crop', 1300)), 0.77 * H / 1080), sh = 1080 * s, ty = (H - sh) / 2, tx = (W - 1920 * s) / 2;
  const ls = ar < 0.8 ? 1.7 * W / 1080 : 1.0 * W / 1080;
  const lt = Math.max(0.02 * H, (ty - 65 * ls) / 2);
  const ct = ty + sh + (H - ty - sh) * 0.15;
  return { ori: 'port', top: 0.2 * H, bottom: ct - 0.03 * H, W, css: `--ss:${s.toFixed(4)};--tx:${tx.toFixed(1)}px;--ty:${ty.toFixed(1)}px;--ls:${ls.toFixed(3)};--lt:${lt.toFixed(0)}px;--ct:${ct.toFixed(0)}px;--cf:${Math.max(30, Math.round(0.037 * W))}px;--cw:${Math.round(0.9 * W)}px` };
}
const ratios = flag('--ratio', 'youtube,reels').split(',').map(resolveRatio);
const offset = Number(flag('--offset', 0.3));
const tail = Number(flag('--tail', 2.4));
const bpm = Number(flag('--bpm', 120));
const beat = 60 / bpm;
const lead = Number(flag('--lead', 0.35));
const overlap = 0.55;

import { spawnSync } from 'node:child_process';
const musicLen = (() => { const f = path.join(root, 'audio/music.wav'); if (!fs.existsSync(f)) return 0; return Math.floor(Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout) * 100) / 100 || 0; })();
const rd = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const vdir = flag('--audio', 'audio');   // alternate voice: --audio audio-priya
const rdir = flag('--render', 'render'); // keep variants side by side: --render render-priya
const tlIn = rd(vdir + '/timeline.json');
const groupsIn = rd('build/groups.json');
const sfx = fs.existsSync(path.join(root, 'build/sfx.json')) ? rd('build/sfx.json') : [];
const template = fs.readFileSync(path.join(root, 'build/template.html'), 'utf8');

const lines = tlIn.lines.map((l) => ({ ...l, start: +(l.start + offset).toFixed(3), end: +(l.end + offset).toFixed(3) }));
const total = +(Math.ceil((lines[lines.length - 1].end + tail) * 2) / 2).toFixed(2);

// group starts snap to the music beat grid, a little ahead of their first voice line
const keys = Object.keys(groupsIn);
const G = {};
keys.forEach((k, idx) => {
  const first = lines[groupsIn[k].lines[0]].start;
  let s = idx === 0 ? 0 : Math.round((first - lead) / beat) * beat;
  if (idx > 0 && s > first - 0.1) s -= beat;
  G[k] = { s: +Math.max(0, s).toFixed(3), lines: groupsIn[k].lines };
});
keys.forEach((k, idx) => { G[k].e = +(idx < keys.length - 1 ? G[keys[idx + 1]].s + overlap : total).toFixed(3); });

const at = (spec) => (spec === 'T' ? 0 : spec[0] === 'L' ? lines[+spec.slice(1)].start : G[spec].s);

// captions: <=6 words per chunk, timed by character share of the line
const chunks = [];
lines.forEach((l) => {
  const words = l.text.split(/\s+/);
  const parts = []; let cur = [];
  words.forEach((w) => { cur.push(w); if (cur.length >= 5 || (/[.,!?]$/.test(w) && cur.length >= 3)) { parts.push(cur.join(' ')); cur = []; } });
  if (cur.length) { if (parts.length && cur.length < 2) parts[parts.length - 1] += ' ' + cur.join(' '); else parts.push(cur.join(' ')); }
  const totalChars = parts.reduce((n, p) => n + p.length, 0);
  let t = l.start;
  parts.forEach((p) => { const d = (l.end - l.start) * (p.length / totalChars); chunks.push({ text: p, t0: +t.toFixed(3), t1: +(t + d).toFixed(3) }); t += d; });
});
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const capsHtml = chunks.map((c, i) => `<div class="cap" id="cp${i}" data-t0="${c.t0}" data-t1="${c.t1}"><span>${esc(c.text)}</span></div>`).join('\n  ');

for (const { label: ratio, W, H } of ratios) {
  const lay = layout(W, H);
  const out = path.join(root, rdir, ratio);
  // keep the folder itself (a running preview or Windows can lock it); refresh only what we generate
  for (const f of ['assets', 'index.html']) fs.rmSync(path.join(out, f), { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
  const cp = (src, dst) => { if (fs.existsSync(src)) fs.cpSync(src, dst, { recursive: true }); };
  cp(path.join(root, 'build/assets'), path.join(out, 'assets'));
  cp(path.join(skill, 'assets/motion-kit.js'), path.join(out, 'assets/motion-kit.js'));
  cp(path.join(skill, 'assets/hf-project'), out);
  cp(path.join(root, 'build/compositions'), path.join(out, 'compositions')); // registry blocks from `hyperframes add --dir build`
  cp(path.join(root, vdir, 'voice.wav'), path.join(out, 'assets/voice.wav'));
  cp(path.join(root, 'audio/music.wav'), path.join(out, 'assets/music.wav'));

  let audio = `<audio id="vo" src="assets/voice.wav" data-start="${offset}" data-duration="${tlIn.total}" data-track-index="20" data-volume="1"></audio>\n`;
  if (fs.existsSync(path.join(root, 'audio/music.wav'))) audio += `<audio id="mus" src="assets/music.wav" data-start="0" data-duration="${Math.min(total, musicLen)}" data-track-index="21" data-volume="${flag('--music-vol', 0.8)}"></audio>\n`;
  sfx.forEach((s, i) => {
    const file = [path.join(root, 'build/assets', s.name + '.wav'), path.join(skill, 'assets/sfx', s.name + '.wav')].find((f) => fs.existsSync(f));
    if (!file) { console.warn(`sfx ${s.name} not found`); return; }
    fs.copyFileSync(file, path.join(out, 'assets', 'sfx_' + s.name + '.wav'));
    const dur = Number(execDur(file).toFixed(2));
    const t = +(at(s.at) + (s.off || 0)).toFixed(3);
    audio += `<audio id="sx${i}" src="assets/sfx_${s.name}.wav" data-start="${Math.max(0, t)}" data-duration="${dur}" data-track-index="${22 + (i % 6)}" data-volume="${s.vol ?? 0.5}"></audio>\n`;
  });

  let html = template
    .replaceAll('{{W}}', W).replaceAll('{{H}}', H).replaceAll('{{ORI}}', lay.ori)
    .replaceAll('{{TOTAL}}', total).replace('{{CAPS}}', capsHtml).replace('{{AUDIO}}', audio)
    .replace('/*__TLN__*/null', JSON.stringify({ total, offset, beat, lines, G, ori: lay.ori, W, H }));
  // optional per-scene camera for tall canvases: groups.json "G3": {"lines":[2], "focus":[x,y,w,h]} (stage px) fills the content band with that box
  let focusCss = '';
  if (lay.ori === 'port') for (const [id, g] of Object.entries(groupsIn)) {
    if (!g.focus) continue;
    const [fx, fy, fw, fh] = g.focus, band = lay.bottom - lay.top;
    const sc = Math.min(1.6, (0.94 * W) / fw, band / fh), cy = (lay.top + lay.bottom) / 2;
    focusCss += `#${id} .stage{--ss:${sc.toFixed(4)};--tx:${(W / 2 - (fx + fw / 2) * sc).toFixed(1)}px;--ty:${(cy - (fy + fh / 2) * sc).toFixed(1)}px}`;
  }
  html = html.replace('</head>', `<style>:root{${lay.css}}${focusCss}</style>\n</head>`);
  keys.forEach((k, idx) => {
    html = html.replaceAll(`{{start:${k}}}`, G[k].s).replaceAll(`{{dur:${k}}}`, +(G[k].e - G[k].s).toFixed(3)).replaceAll(`{{track:${k}}}`, idx % 2);
  });
  const left = html.match(/\{\{[^}]+\}\}/g);
  if (left) { console.error('unresolved tokens:', [...new Set(left)].join(' ')); process.exit(1); }
  fs.writeFileSync(path.join(out, 'index.html'), html);
  console.log(`${rdir}/${ratio}: ${W}x${H}, ${total}s, ${keys.length} groups, ${chunks.length} captions, ${sfx.length} sfx`);
}
console.log('group starts:', keys.map((k) => `${k}@${G[k].s}`).join(' '));
{ // music was built for one voice timing; hits should land on the logo reveal and the end card of THIS voice
  const snap = (t) => +(Math.round(t / (60 / bpm)) * (60 / bpm)).toFixed(2);
  const reveal = snap((lines[1] ? lines[1].start : 4) + offset);
  console.log(`music: node music.mjs track --out ${vdir}/music_raw.wav --bpm ${bpm} --dur ${Math.ceil(total) + 1} --hit ${reveal},${snap(G[keys[keys.length - 1]].s)}  (then loudnorm, copy to audio/music.wav)`);
}

function execDur(f) {
  // wav header: bytes/sec at 28, data size at 40 (our own and the kit's wavs are plain PCM)
  const b = fs.readFileSync(f);
  let o = 12; while (o < b.length - 8) { const id = b.toString('ascii', o, o + 4), sz = b.readUInt32LE(o + 4); if (id === 'data') return sz / b.readUInt32LE(28); o += 8 + sz; }
  return 1;
}
