#!/usr/bin/env node
// Royalty-free procedural music + SFX (no downloads, no licence worries, no AI service).
//   node music.mjs track --out music.wav [--bpm 120] [--dur 64] [--seed 1] [--hit 6.0,41.9] [--style house|calm]
//   node music.mjs sfx --out assets/sfx          (whoosh, suck, riser, hit, click, ping, swell)
// Beats land exactly on k * 60/bpm seconds, so the video can snap its cuts to the same grid (see build notes).
// Honest limit: this is a clean 4-on-the-floor / pad / pluck bed, not a produced track. For a bigger sound use
// a licensed track and set --music in the video.json.
import fs from 'node:fs';
import path from 'node:path';

const [cmd, ...rest] = process.argv.slice(2);
const flag = (n, d = null) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : d; };
const SR = 48000;
let seed = Number(flag('--seed', 1));
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const noise = () => rnd() * 2 - 1;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function wav(file, L, R) {
  const n = L.length, buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  const g = pk > 0.98 ? 0.98 / pk : 1;
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g)) * 32767), 46 + i * 4);
  }
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, buf);
}
const lp = (a) => { let y = 0; return (x) => (y += a * (x - y)); };
const hp = (a) => { let y = 0, px = 0; return (x) => { y = a * (y + x - px); px = x; return y; }; };

if (cmd === 'track') {
  const bpm = Number(flag('--bpm', 120)), dur = Number(flag('--dur', 64));
  const style = flag('--style', 'house');
  const hits = (flag('--hit', '') || '').split(',').filter(Boolean).map(Number);
  const N = Math.round(dur * SR), L = new Float32Array(N), R = new Float32Array(N);
  const beat = 60 / bpm;
  const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
  const roots = [33, 29, 36, 31];
  const add = (i, v, pan = 0) => { if (i < 0 || i >= N) return; L[i] += v * (1 - Math.max(0, pan)); R[i] += v * (1 + Math.min(0, pan)); };
  // energy envelope: calm intro, build, full groove, last-bar lift
  const energy = (t) => (t < 4 ? 0.25 : t < 8 ? 0.55 : 1) * (style === 'calm' ? 0.6 : 1);
  // pad
  const lpL = lp(0.02), lpR = lp(0.02);
  for (let i = 0; i < N; i++) {
    const t = i / SR, bar = Math.floor(t / (beat * 4)), ch = chords[bar % 4];
    let s = 0;
    for (const m of ch) for (const d of [-0.12, 0.12]) { const ph = (t * mtof(m + 12) * (1 + d * 0.004)) % 1; s += (ph * 2 - 1); }
    const env = Math.min(1, (t % (beat * 4)) / 0.4) * 0.5 + 0.5;
    add(i, lpL(s) * 0.05 * env * (0.6 + 0.4 * energy(t)), -0.3);
  }
  // beats
  for (let b = 0, t = 0; t < dur; b++, t = b * beat) {
    const i0 = Math.round(t * SR), e = energy(t), bar = Math.floor(b / 4), step = b % 4;
    const full = t >= 4;
    if (full) { // kick
      for (let k = 0; k < 0.28 * SR; k++) { const tt = k / SR; add(i0 + k, Math.sin(2 * Math.PI * (45 * tt + (110 / 30) * (1 - Math.exp(-30 * tt)))) * Math.exp(-tt * 9) * 0.9 * e); }
    }
    if (t >= 8 && (step === 1 || step === 3)) { // clap
      const f = hp(0.9); for (let k = 0; k < 0.16 * SR; k++) { const tt = k / SR; add(i0 + k, f(noise()) * Math.exp(-tt * 28) * 0.32, 0.1); }
    }
    if (t >= 4) { // offbeat hat + 16th ghost
      for (const off of [0.5, 0.25, 0.75]) {
        const f = hp(0.97), ii = i0 + Math.round(off * beat * SR), g = off === 0.5 ? 0.22 : 0.07;
        for (let k = 0; k < 0.06 * SR; k++) add(ii + k, f(noise()) * Math.exp(-(k / SR) * 70) * g * e, 0.2);
      }
    }
    // bass: 8th-note groove on chord root
    if (t >= 4) {
      const r = roots[bar % 4];
      for (const off of [0, 0.5]) {
        const ii = i0 + Math.round(off * beat * SR), m = off ? r + 12 : r, f0 = mtof(m);
        const lb = lp(0.08);
        for (let k = 0; k < 0.4 * beat * SR; k++) { const tt = k / SR; add(ii + k, lb(((tt * f0) % 1) * 2 - 1) * Math.exp(-tt * 5) * 0.5 * e + Math.sin(2 * Math.PI * f0 * tt) * Math.exp(-tt * 4) * 0.25 * e); }
      }
    }
    // pluck arp (16ths) from 12 s on
    if (t >= 12) {
      const ch = chords[bar % 4];
      for (let q = 0; q < 4; q++) {
        const ii = i0 + Math.round(q * beat * SR / 4), m = ch[(step * 4 + q) % 3] + 12 + ((q % 2) ? 12 : 0), f0 = mtof(m);
        for (let k = 0; k < 0.22 * SR; k++) { const tt = k / SR; add(ii + k, (Math.sin(2 * Math.PI * f0 * tt) + 0.4 * Math.sin(4 * Math.PI * f0 * tt)) * Math.exp(-tt * 14) * 0.06, (q % 2) ? 0.35 : -0.35); }
      }
    }
  }
  // impact hits (logo reveal etc.): low boom + noise sweep, plus a riser into it
  for (const t of hits) {
    const i0 = Math.round(t * SR);
    for (let k = 0; k < 1.4 * SR; k++) { const tt = k / SR; add(i0 + k, Math.sin(2 * Math.PI * (38 + 90 * Math.exp(-tt * 14)) * tt) * Math.exp(-tt * 2.6) * 0.8); }
    const f = hp(0.85); for (let k = 0; k < 0.9 * SR; k++) { const tt = k / SR; add(i0 + k, f(noise()) * Math.exp(-tt * 5) * 0.28); }
    const rl = Math.round(2 * beat * SR), f2 = lp(0.2);
    for (let k = 0; k < rl; k++) { const x = k / rl; add(i0 - rl + k, f2(noise()) * x * x * 0.3); }
  }
  // fade in/out
  const fi = Math.round(0.3 * SR), fo = Math.round(2.0 * SR);
  for (let i = 0; i < fi; i++) { L[i] *= i / fi; R[i] *= i / fi; }
  for (let i = 0; i < fo; i++) { const g = i / fo; L[N - 1 - i] *= g; R[N - 1 - i] *= g; }
  wav(flag('--out', 'music.wav'), L, R);
  console.log(`music -> ${flag('--out', 'music.wav')} (${dur}s, ${bpm} BPM, beat ${beat.toFixed(3)}s, ${style})`);
} else if (cmd === 'sfx') {
  const out = flag('--out', 'sfx');
  const mk = (name, sec, fn) => {
    const N = Math.round(sec * SR), L = new Float32Array(N), R = new Float32Array(N);
    for (let i = 0; i < N; i++) { const v = fn(i / SR, i / N); L[i] = v[0]; R[i] = v[1]; }
    wav(path.join(out, name + '.wav'), L, R);
  };
  { const f = lp(0.1), g = hp(0.9); mk('whoosh', 0.7, (t, x) => { const e = Math.sin(Math.PI * x) ** 2; const a = 0.02 + 0.5 * x; const v = lp(a)(noise()) * e * 1.6; return [v, v * 0.9]; }); }
  { const f = lp(0.05); mk('suck', 0.9, (t, x) => { const a = 0.6 - 0.55 * x; const v = lp(a)(noise()) * (x ** 1.5) * (1 - x * 0.2) * 1.4; return [v, v]; }); }
  { mk('riser', 2.0, (t, x) => { const v = lp(0.03 + 0.6 * x * x)(noise()) * x * x * 1.5 + Math.sin(2 * Math.PI * (200 + 1400 * x * x) * t) * 0.05 * x; return [v, v]; }); }
  mk('hit', 1.4, (t) => { const v = Math.sin(2 * Math.PI * (38 + 90 * Math.exp(-t * 14)) * t) * Math.exp(-t * 2.8) * 0.9 + hp(0.85)(noise()) * Math.exp(-t * 7) * 0.25; return [v, v]; });
  mk('click', 0.08, (t) => { const v = Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 90) * 0.7 + noise() * Math.exp(-t * 200) * 0.2; return [v, v]; });
  mk('ping', 1.1, (t) => { const v = (Math.sin(2 * Math.PI * 1318 * t) + 0.5 * Math.sin(2 * Math.PI * 1976 * t)) * Math.exp(-t * 5) * 0.35; return [v, v]; });
  mk('swell', 1.6, (t, x) => { const v = (Math.sin(2 * Math.PI * 220 * t) + Math.sin(2 * Math.PI * 330 * t) + Math.sin(2 * Math.PI * 440 * t)) * Math.sin(Math.PI * x) ** 2 * 0.12; return [v, v]; });
  console.log(`sfx -> ${out}`);
} else { console.error('usage: music.mjs track|sfx --out <path>'); process.exit(1); }
