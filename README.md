# FrameFlow: a Claude Code skill for product and company promo videos

Give Claude your product (a website, a feature PDF, a script, or just a description). It writes its own script, captures the **real** product screens, builds a dynamic motion-graphics video in code (HTML + GSAP rendered by [HyperFrames](https://github.com/heygen-com/hyperframes)), records a human-sounding voiceover, adds beat-synced music and sound effects, checks the result, and exports **16:9 and 9:16** MP4s with captions, a thumbnail and share copy. English, Hindi, Hinglish and other languages.

No timeline dragging. No manual keyframes.

## What it does

| Step | What happens |
|---|---|
| Intake | Asks only what blocks the work (product, goal, language, **voice**, access to your live app), with a default next to each question |
| Facts | Reads your site / PDF into `facts.md`. Only claims it can trace; no invented stats |
| Real screens | `capture_screens.mjs` takes sharp screenshots and screen recordings of your site, local app, or logged-in app (**you sign in yourself**; the skill never types or stores a password). Blur or hide personal data before the shot |
| Script + storyboard | Writes its own script (the one you give is a source, not the final), then a shot table you approve |
| Voice | **Sarvam Bulbul** (Indian languages), ElevenLabs, free edge-tts, or your own recording. `voice.mjs sample` renders one line in several voices so you pick; a second voice is one re-run |
| Build | One HTML template + `timeline.json`: swap the voice and every scene re-times itself. Kinetic text, 3D-tilted UI, cursor ripples, counters, drawn flow lines, zoom-through and wipe transitions |
| Music + SFX | `music.mjs` synthesizes a royalty-free beat-grid bed and sound effects; scene cuts snap to the beat |
| Optional 3D | `blender.mjs` renders real 3D phone / laptop / screen-wall / logo layers if you have Blender |
| QC + export | `hyperframes check`, stills of every scene, `qc_video.mjs` (codec, size, fps, -14 LUFS, true peak, silence, black/frozen frames). Each video in its own folder |

The skill picks a render profile for your PC (1080p/30 fps on most machines, 720p fallback) with `preflight.mjs`.

## Install

Needs only Node.js 22+. Setup downloads the rest into `.\tools` (ffmpeg, Python venv with edge-tts/pypdf/pillow/yt-dlp, HyperFrames, its Chrome); Python 3.10+ or uv is used for the venv. Whisper (1-3 GB, optional) only with `--with-whisper`. Blender is never installed for you. Tested on Windows 11: clean-folder setup (ffmpeg, venv, HyperFrames, Chrome) and full renders at 16:9, 9:16, 1:1, 4:5 and 21:9 with QC. Not run yet: Blender 3D, paid voices, macOS/Linux. `setup.sh` for macOS/Linux is provided but **not tested** there.

```powershell
git clone <this repo> ; cd <this repo>
powershell -ExecutionPolicy Bypass -File .\setup.ps1     # ffmpeg, python venv, edge-tts, HyperFrames into .\tools
. .\env.ps1                                              # put the tools on PATH for this shell
node .claude/skills/frameflow/scripts/preflight.mjs --fix
```

Open the folder in Claude Code and say: *"Make a 60 second promo for my product, here is the website and a feature PDF."* The skill is `.claude/skills/frameflow/`. It also uses the `/hyperframes` skills from the HyperFrames repo if you have them installed (they are not copied here).

## Use the scripts directly

```powershell
node .claude/skills/frameflow/scripts/new_project.mjs my-product --video launch-60s
node .claude/skills/frameflow/scripts/capture_screens.mjs https://example.com --out projects/my-product/videos/01-launch-60s/build/assets --pages ",features" --scroll 8
node .claude/skills/frameflow/scripts/voice.mjs sample "Meet Acme. Turn every chat into a customer." --engine edge --voices en-IN-NeerjaNeural,en-IN-PrabhatNeural --out samples
node .claude/skills/frameflow/scripts/voice.mjs render lines.json --engine edge --voice en-IN-NeerjaExpressiveNeural --out audio
node .claude/skills/frameflow/scripts/music.mjs track --out audio/music_raw.wav --bpm 120 --dur 64 --hit 4.5,55.5
node .claude/skills/frameflow/scripts/build_video.mjs projects/my-product/videos/01-launch-60s --ratio youtube,reels,instagram-feed   # any platform name, ratio (4:5, 21:9) or pixels (1080x1350); --list shows names
node .claude/skills/frameflow/scripts/qc_video.mjs final.mp4 --size 1920x1080 --fps 30
```

A finished 60 s build to copy from: `.claude/skills/frameflow/assets/promo-example/` (template, scene groups, SFX map; bring your own images).

## Keys and cost

Paid voices only run after you agree to the character count (`--yes`). Keys come from environment variables and are never asked for in chat or written to files:
`SARVAM_API_KEY`, `ELEVENLABS_API_KEY`, optional `PEXELS_API_KEY`. No voice is cloned without that person's consent.

## Honest limits

- Screens are real captures or faithful HTML rebuilds, not live app recordings, unless you supply recordings. Invented numbers are labelled "Sample data" on screen.
- CSS 3D tilt is good, not photoreal. Blender mode gives real lighting but its script is written for Blender 4.x and **not yet run on a Blender machine**; preview first.
- The built-in music is a simple synthesized bed; a licensed track sounds bigger.
- The free voice is clearly synthetic; Sarvam or ElevenLabs sound more human. Nobody can judge naturalness except a native speaker: listen once.
- Nothing is a substitute for watching the final video.

## Layout

```text
.claude/skills/frameflow/   SKILL.md, references/, scripts/, assets/ (fonts, sfx, motion kit, example, blender scene)
setup.ps1 / setup.sh / env.ps1  toolchain installer and PATH helper
make-video.ps1 / test.ps1       quick wrapper: a YouTube URL or MP4 -> title card + burned captions
projects/<company>/             your brand files and videos (git-ignored)
```

## License

MIT (see `LICENSE`). Fonts under `assets/fonts` are SIL OFL 1.1 (see `OFL.txt`).
