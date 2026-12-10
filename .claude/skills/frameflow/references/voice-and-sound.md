# Voice and sound

Voice is the biggest quality signal. Generate it before animating, measure it, then time the picture to it.

## Ask the user (step 1), with these choices

| Choice | Sounds | Cost | Notes |
|---|---|---|---|
| **Own recording** | Fully human | Free | Best for founders and authenticity. Needs a quiet room and a decent mic. |
| **Sarvam AI (Bulbul)** | Natural Indian voices; best for Hindi, Hinglish and Indian English | The user's Sarvam credits | The user sets `SARVAM_API_KEY` in their environment. Show the character count, get a yes, then add `--yes`. See "Sarvam" below. |
| **ElevenLabs** | Closest to human, handles Hindi, English and Hinglish | The user's credits | The user sets `ELEVENLABS_API_KEY` in their environment and picks a voice from their library. Show the character count and get a yes before generating. |
| **Free neural voice (edge-tts)** | Clear and decent, still slightly synthetic | Free, needs internet | Good for drafts and low budgets. Tell the user plainly that it is less human. |
| **No voice** | Captions and music only | Free | Works well for 9:16 shorts and sound-off viewing. |

Never clone a real person's voice without that person's written consent.

## Setup for the free voices

`uv pip install --python tools/venv/Scripts/python.exe edge-tts`. List voices: `node scripts/voice.mjs list-edge hi` (or `en-IN`).

| Language | Male | Female |
|---|---|---|
| Hindi / Hinglish | `hi-IN-MadhurNeural` | `hi-IN-SwaraNeural` |
| Indian English | `en-IN-PrabhatNeural` | `en-IN-NeerjaNeural`, `en-IN-NeerjaExpressiveNeural` |
| US / UK English | run `list-edge en-US` or `en-GB` | |

## Sarvam (recommended for Indian languages)

`node scripts/voice.mjs render audio/lines.json --engine sarvam --voice shubh --model bulbul:v3 --lang en-IN [--pace 1.05] --out audio` (add `--yes` after the user agrees to the character count). Endpoint `POST https://api.sarvam.ai/text-to-speech`, header `api-subscription-key`, 2500 characters per call (one call per line here).

- `bulbul:v3` speakers: `shubh`, `ritu`, `priya`, `simran` (more in Sarvam's docs). `bulbul:v4-flash` uses persona ids such as `shubh_enhi_ads` (English-Hindi mix, ad tone). A speaker must match the model.
- `--lang`: `en-IN`, `hi-IN`, and the other Indian codes. Hinglish: write Hindi words in Devanagari in the `tts` field and English words in Latin; keep the caption in `text`.
- Sample two or three speakers on the hardest line before the full run; let the user pick.
- Without a key, fall back to edge-tts and say so. Never ask for the key in chat.

## Let the user choose, and change, the voice

1. Ask (step 1) who should speak: gender, tone, language, paid or free. Do not pick for them silently.
2. Generate one hard line in 2 to 4 voices: `node scripts/voice.mjs sample "<line>" --engine edge --voices en-IN-NeerjaNeural,en-IN-PrabhatNeural,hi-IN-SwaraNeural --out samples` (paid engines need `--yes` after the user agrees to `characters x voices`). Give them the file paths to play.
3. Render the full voice into `audio-<name>/`, build into `render-<name>/` (`build_video.mjs --audio audio-<name> --render render-<name>`), export into its own folder. Never overwrite the first version unless asked.
4. Each voice has its own length: the build prints a `music:` line with the beat-aligned hit times for the new timing. Regenerate the bed with it so the hits land on the logo reveal and end card.

## Generate

1. From `script.md`, write `audio/lines.json`: `[{"id":"s1","text":"<caption>","tts":"<spoken text>"}]`. One entry per sentence or shot, so timing stays controllable.
2. Free voice: `node scripts/voice.mjs render audio/lines.json --engine edge --voice hi-IN-MadhurNeural --out audio`
3. ElevenLabs: `node scripts/voice.mjs render audio/lines.json --engine elevenlabs --voice <voice_id> --out audio` prints the character count and stops. After the user agrees, add `--yes`.
4. Output: `audio/voice.wav` and `audio/timeline.json` (start and end of each line in seconds). The build reads the timeline.
5. Own recording: `node scripts/voice.mjs clean <file> --out audio/voice.wav` (high-pass, de-noise, level). For timing run Whisper with word timestamps: `whisper <file> --model small --language hi --word_timestamps True --output_format json --output_dir audio`. Use `en` for English; for Hinglish use `hi`, then check the words by ear.

## Listen and fix

- Generate a 10 to 15 s sample of the hardest lines first, so the user can approve the voice before the full run.
- If a line is too long for its shot, shorten the words, not the speed. If the whole voice runs long, cut lines; re-generate.
- Mispronounced names: change the `tts` field only (phonetic spelling), re-run only that line.
- Tell the user to listen to the whole voice once. Only a native speaker can judge naturalness.

## Music

**Built-in option (no licence worries):** `node scripts/music.mjs track --out audio/music_raw.wav --bpm 120 --dur <video length+1> --hit <logo reveal s>,<CTA s>` makes a 120 BPM house-style bed (pad, bass, kick, hats, plucks, risers into the hits). Beats land on `k * 60/bpm`, and `build_video.mjs` snaps scene starts to that grid. Level it with `loudnorm=I=-22`, then mix it at `--music-vol 0.35` so it sits about 10 dB under the voice. `node scripts/music.mjs sfx --out assets/sfx` makes whoosh, suck, riser, hit, click, ping and swell. Say plainly that it is a simple synthesized bed; a licensed track sounds bigger.

- Ask for a track the user has the rights to. Otherwise use a free track with a licence that allows commercial use and social posting (CC0, or CC BY with the credit placed in the description). Record title, creator, source, licence, date in `REPORT.md`.
- Choose after hearing the voice. Instrumental, no vocals under speech. Tempo that suits the cut rhythm; put big visual changes on beats (`npx hyperframes beats <track>` writes beat times).
- Build the sound as one piece: music, then voice on top, then small effects.

## Mix

| Layer | Level |
|---|---|
| Voice | clearest element, about -16 LUFS on its own |
| Music | 15 to 25 dB under the voice while speaking, lifts in gaps and at the end card |
| Effects | quiet, never above the voice; one soft sound per visible action |
| Master | about -14 LUFS integrated, true peak below -1 dBTP |

Ducking and measurement: use `/media-use` (`references/mixing.md`) and `npx hyperframes normalize-audio`. `assets/sfx/` has tick, pop, chime, counter, fill, snap, star, success and switch sounds. Use tick for list items, counter while numbers roll, chime or success on the final card. No whoosh on every transition.

## Check

`node scripts/qc_video.mjs <final.mp4>` reports loudness and peak. A voice that is hard to hear, or music that fights it, is a fail even when the numbers pass: play the file.
