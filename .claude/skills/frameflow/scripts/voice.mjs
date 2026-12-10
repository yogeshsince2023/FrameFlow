#!/usr/bin/env node
// Voiceover: one audio clip per script line, joined with gaps, plus a timeline the build uses.
//   node voice.mjs render lines.json --engine edge|sarvam|elevenlabs --voice <id> --out <dir> [--gap 0.35] [--rate +0%] [--model m] [--lang en-IN] [--pace 1.0] [--yes]
//   sarvam: key in env SARVAM_API_KEY; per-line "lang" overrides --lang (hi-IN, en-IN ...)
//   node voice.mjs sample "text" --engine edge --voices id1,id2 --out samples   (same line in several voices)
//   node voice.mjs clean <recording> --out voice.wav        (user's own recording: de-noise + level)
//   node voice.mjs list-edge [hi|en-IN|...]                 (free neural voices)
// lines.json: [{ "id": "s1", "text": "caption text", "tts": "optional text to speak instead" }]
// ElevenLabs spends the user's credits: it prints the character count and stops unless --yes is passed.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const [cmd, ...rest] = process.argv.slice(2);
const flag = (n, d = null) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : d; };
const sh = (c, a, o = {}) => spawnSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 28, ...o });
const need = (r, what) => { if (r.status !== 0) { console.error(`${what} failed:\n${(r.stderr || r.stdout || '').slice(-600)}`); process.exit(1); } return r; };
const dur = (f) => Number(need(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]), 'ffprobe').stdout);

if (cmd === 'list-edge') {
  const r = need(sh('python', ['-m', 'edge_tts', '--list-voices']), 'edge-tts (pip install edge-tts)');
  const q = rest[0];
  console.log(r.stdout.split(/\r?\n/).filter((l) => /Neural/.test(l) && (!q || l.startsWith(q) || l.includes(q))).join('\n'));
} else if (cmd === 'clean') {
  const input = rest.find((a) => !a.startsWith('--') && a !== flag('--out'));
  const out = flag('--out', 'voice.wav');
  need(sh('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', input, '-af', 'highpass=f=80,afftdn=nr=12,loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '1', out]), 'ffmpeg clean');
  console.log(`cleaned -> ${out} (${dur(out).toFixed(1)}s)`);
} else if (cmd === 'render') {
  const linesFile = rest.find((a) => !a.startsWith('--') && ![flag('--engine'), flag('--voice'), flag('--out'), flag('--gap'), flag('--rate'), flag('--model'), flag('--lang'), flag('--pace'), flag('--temp')].includes(a));
  const engine = flag('--engine', 'edge');
  const voice = flag('--voice');
  const outDir = path.resolve(flag('--out', 'voice'));
  const gap = Number(flag('--gap', 0.35));
  const lines = JSON.parse(fs.readFileSync(linesFile, 'utf8'));
  if (!voice) { console.error('--voice required (edge: e.g. hi-IN-MadhurNeural; elevenlabs: a voice_id)'); process.exit(1); }
  fs.mkdirSync(path.join(outDir, 'lines'), { recursive: true });

  const chars = lines.reduce((n, l) => n + (l.tts || l.text).length, 0);
  if ((engine === 'elevenlabs' || engine === 'sarvam') && !rest.includes('--yes')) {
    console.log(`${engine} will use about ${chars} characters of the user's credits. Re-run with --yes after they agree.`);
    process.exit(2);
  }
  const key = engine === 'sarvam' ? process.env.SARVAM_API_KEY : process.env.ELEVENLABS_API_KEY;
  if (engine !== 'edge' && !key) { console.error(`${engine === 'sarvam' ? 'SARVAM_API_KEY' : 'ELEVENLABS_API_KEY'} is not set (never ask the user to paste it into chat; they set it in their environment)`); process.exit(1); }

  const wavs = [];
  for (const l of lines) {
    const text = l.tts || l.text;
    const raw = path.join(outDir, 'lines', `${l.id}.mp3`);
    if (engine === 'edge') {
      const tf = path.join(outDir, 'lines', `${l.id}.txt`);
      fs.writeFileSync(tf, text, 'utf8');
      need(sh('python', ['-m', 'edge_tts', '--voice', voice, '--rate', flag('--rate', '+0%'), '--file', tf, '--write-media', raw]), `edge-tts line ${l.id}`);
    } else if (engine === 'elevenlabs') {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: flag('--model', 'eleven_multilingual_v2'), voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true } }),
      });
      if (!res.ok) { console.error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 300)}`); process.exit(1); }
      fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
    } else if (engine === 'sarvam') {
      // Sarvam Bulbul: POST /text-to-speech, base64 WAV in audios[0]. Speaker must match the model (v3: shubh, ritu, priya...; v4-flash: shubh_enhi_ads...).
      const res = await fetch('https://api.sarvam.ai/text-to-speech', {
        method: 'POST',
        headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language_code: l.lang || flag('--lang', 'en-IN'), model: flag('--model', 'bulbul:v3'), speaker: voice, pace: Number(flag('--pace', 1.0)), temperature: Number(flag('--temp', 0.6)), speech_sample_rate: 24000 }),
      });
      if (!res.ok) { console.error(`Sarvam ${res.status}: ${(await res.text()).slice(0, 300)}`); process.exit(1); }
      fs.writeFileSync(raw, Buffer.from((await res.json()).audios[0], 'base64'));
    } else { console.error(`unknown engine ${engine}`); process.exit(1); }
    const wav = path.join(outDir, 'lines', `${l.id}.wav`);
    need(sh('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.35:stop_threshold=-45dB', '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', wav]), 'ffmpeg convert');
    wavs.push(wav);
  }
  const sil = path.join(outDir, 'lines', '_gap.wav');
  need(sh('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(gap), '-c:a', 'pcm_s16le', sil]), 'ffmpeg gap');
  const list = wavs.flatMap((w, i) => (i < wavs.length - 1 ? [w, sil] : [w])).map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n');
  fs.writeFileSync(path.join(outDir, 'lines', '_list.txt'), list);
  const voiceWav = path.join(outDir, 'voice.wav');
  need(sh('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(outDir, 'lines', '_list.txt'), '-c', 'copy', voiceWav]), 'ffmpeg concat');

  let t = 0;
  const timeline = lines.map((l, i) => {
    const d = dur(wavs[i]);
    const row = { id: l.id, text: l.text, start: +t.toFixed(3), end: +(t + d).toFixed(3) };
    t += d + gap;
    return row;
  });
  fs.writeFileSync(path.join(outDir, 'timeline.json'), JSON.stringify({ engine, voice, gap, total: +dur(voiceWav).toFixed(3), lines: timeline }, null, 2));
  console.log(`voice.wav ${dur(voiceWav).toFixed(1)}s, ${lines.length} lines -> ${path.join(outDir, 'timeline.json')}`);
} else if (cmd === 'sample') {
  // hear the same line in several voices before committing: node voice.mjs sample "text" --engine edge --voices a,b,c --out samples [--lang en-IN --model ..] [--yes]
  const text = rest.find((a) => !a.startsWith('--') && ![flag('--engine'), flag('--voices'), flag('--out'), flag('--lang'), flag('--model'), flag('--rate'), flag('--pace')].includes(a));
  const engine = flag('--engine', 'edge'); const voices = (flag('--voices') || '').split(',').filter(Boolean);
  const outDir = path.resolve(flag('--out', 'samples'));
  if (!text || !voices.length) { console.error('usage: voice.mjs sample "<text>" --engine edge --voices id1,id2,id3 --out samples'); process.exit(1); }
  if (engine !== 'edge' && !rest.includes('--yes')) { console.log(`${engine} will use about ${text.length * voices.length} characters (${voices.length} voices). Re-run with --yes after the user agrees.`); process.exit(2); }
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = path.join(outDir, '_line.json'); fs.writeFileSync(tmp, JSON.stringify([{ id: 's', text }]));
  const pass = ['--model', '--lang', '--rate', '--pace'].flatMap((f) => (flag(f) ? [f, flag(f)] : []));
  for (const v of voices) {
    const r = sh(process.execPath, [process.argv[1], 'render', tmp, '--engine', engine, '--voice', v, '--out', path.join(outDir, v), ...pass, ...(rest.includes('--yes') ? ['--yes'] : [])]);
    if (r.status === 0) { fs.copyFileSync(path.join(outDir, v, 'voice.wav'), path.join(outDir, `${v}.wav`)); console.log(`sample ${v} -> ${path.join(outDir, v + '.wav')}`); } else console.error(`${v} failed: ${(r.stderr || r.stdout).slice(-200)}`);
  }
} else {
  console.log('commands: render | sample | clean | list-edge   (see header of this file)');
}
