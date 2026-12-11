---
name: frameflow
description: Make eye-catching product and company promotional videos for a company, a software product or one feature (launch, explainer, demo, company intro, social shorts) in English, Hindi, Hinglish or any other language, from the user's script, feature docs, website or a reference video. Picks a render quality that fits the user's PC, writes its own script, storyboard, voiceover plan, builds with HyperFrames and delivers 9:16, 16:9 and 1:1 files for YouTube, Reels, Shorts and LinkedIn. Use for "make a video for my product", "promo", "product video", "feature video", "explainer for my software", "company video", "make it like this reference video", "Hindi/Hinglish voiceover video".
---

# FrameFlow

Turns "here is my product" into a finished, postable video. The user supplies the facts; this skill writes its own script, plans every shot, builds the video as code and checks it before showing it.

It sits on top of the `/hyperframes` skill (render contract, motion rules, launch and vertical film rules) and `/media-use` (sound mixing, logos). Read those when this file points at them. Do not copy their rules here. If those skills are not installed, the `hyperframes` CLI from setup is enough for everything in this skill.

## Rules that never bend

1. **Only true claims.** Every number, feature name and promise on screen or in the voice must trace to something the user gave or the product itself shows (`brand/facts.md`, one source per line). No invented stats, customers, reviews or awards. Unknown number: ask, or leave it out.
2. **Real product on screen.** Use real screenshots, recordings or a faithful rebuild of the real UI. Never a made-up dashboard. Remove customer names, phone numbers and keys from anything shown; swap in obvious placeholders.
3. **Script is a source, not the final.** Rewrite for the platform, the language and the first 2 seconds. Keep the user's facts and any line they marked "exact".
4. **Ask only what blocks the work**, in one message, with a default beside each question. If the user says "just make it", use defaults and say which you used.
5. **Never spend the user's money or share secrets.** Paid voice (ElevenLabs) only after they agree to the character count. API keys come from environment variables; never ask for one in chat or print one.
6. **Voices of real people only with that person's consent.** No cloning someone else.
7. **Look before you say done.** Review stills from every shot and every transition, then run `qc_video.mjs`. Say what you checked and what you could not.

## The workflow

Folder layout and scripts: `scripts/` next to this file. Run them with `node`. The project tools (ffmpeg, python, hyperframes) live in `tools/`; put them on PATH first by running `. .\env.ps1` in PowerShell.

| # | Step | Output | Stop and ask? |
|---|---|---|---|
| 0 | **Preflight (self-healing)**: `node <skill>/scripts/preflight.mjs --fix --out projects/<co>/.profile.json` | Hardware report, repaired tools, render profile | Only if `uv`/`node` prerequisites are missing |
| 1 | **Intake**: `references/intake.md` | Filled `brief.md` | Yes, if anything required is missing |
| 2 | **Research + Hooks/Graphics**: capture site, read docs, pull hooks/icons/stock via `fetch_assets.mjs` | `brand/`, `facts.md`, `build/assets/` | No |
| 3 | **Reference** (only if given): `references/reference-video.md` | `style-spec.md` | No |
| 4 | **Script**: `references/script-and-language.md` | `script.md` (one per language) | No |
| 5 | **Storyboard**: `references/storyboard-and-style.md` | `storyboard.md` + preview sheet | **Yes: approve or give notes by shot number** |
| 6 | **Voice**: `references/voice-and-sound.md` (Sarvam for Indian voices, free edge voice as fallback) | `audio/voice.wav`, `timeline.json` | Yes, voice choice and cost (asked in step 1) |
| 7 | **Build** in HyperFrames: `references/build-qc-deliver.md` ("Promo build pipeline": template + timeline + `build_video.mjs`) | `build/`, `render/<ratio>/` | No |
| 8 | **Review and fix**: stills, QC script | `review/`, fixes | No |
| 9 | **Render and deliver** | `exports/`, share copy, `REPORT.md` | No |

Gate rule: stop only at the rows marked Yes. If the user opted out ("no stops"), still show the storyboard in the final message.

### Step 0 · Preflight, self-healing, and render profile

Run `preflight.mjs --fix`. It downloads and installs whatever is missing into `tools/` with no questions asked (ffmpeg, Python venv, `edge-tts`, `pypdf`, `pillow`, `yt-dlp`, `hyperframes`, and its Chrome), and probes NVENC. Only Node 22+ must pre-exist; Python or uv is needed for the venv. `--with-whisper` adds openai-whisper (1-3 GB; only when the user needs to time their own recording or a reference video). Never install Blender for the user. Follow `references/self-healing.md` whenever any setup, check, or render step fails—repair and retry before stopping. Then tell the user in two lines: what the PC is, and the quality you will render. Do not ask them to choose unless the profile says the PC is low-spec.

| Profile | When | Canvas | Notes |
|---|---|---|---|
| `draft` | under 6 GB RAM or under 4 cores | 720p, 24 fps | Render only 9:16 first. |
| `standard-lite` | 6 to 12 GB RAM | 1080p, 30 fps | Fall back to 720p if a render fails or takes over ~15x the video length. |
| `standard` | most PCs | 1080p, 30 fps | Default. |
| `high` | 24+ GB, 12+ cores, 8+ GB GPU | 1080p, 4K allowed | One 4K render at a time. |

Canvas sizes: 1080p = 1920x1080 / 1080x1920 / 1080x1080. 720p = 1280x720 / 720x1280 / 720x720. Always build to the canvas in the profile; the user can ask for a higher tier and be warned about time.

### Step 1 to 3 · Know the product, hooks & internet graphics

Follow `references/intake.md` and `references/hooks-and-graphics.md`. Minimum before any writing: **what the product is, who it is for, the goal of the video, and at least one source of facts** (website URL, feature document, or script). If none exists, ask for one. Do not write a script from imagination.

Use `scripts/fetch_assets.mjs` to automatically pull:
- **Hooks** (`hooks --topic "..." --live`) from `assets/hooks.json` + live YouTube reference research (`yt-dlp`).
- **SVG icons** (`icons --query "..."`) via Iconify (no API key) and **stock visuals** (`images` via Openverse/Wikimedia, or `video` when `PEXELS_API_KEY` is set) with licences logged in `assets-manifest.json`.
- **Motion blocks** (`blocks --query "..."`) from the 450+ HyperFrames registry.

### Step 4 · Script

Write the script yourself from the facts, hitting the goal, in the requested language(s). If the user supplied a script, still run the polish pass in `references/script-and-language.md` (Opus 5.5 agent, real-world or funny hook, facts untouched) and list the changes. A 9:16 and a 16:9 cut can share one script but not always one shot list. Show word count against the length budget.

### Step 5 · Storyboard

One table, one row per shot: time, what the viewer sees, how it moves, on-screen text, voice line, sound, how it turns into the next shot. Plus a one-line style summary and a contact sheet of key frames if cheap to make. This is the cheapest place to change anything, so wait for approval.

### Step 7 to 9 · Build, check, deliver

Follow `references/build-qc-deliver.md`. Every video gets its own folder: `projects/<company>/videos/<NN-name>/` with `exports/<language>-<ratio>/final.mp4`, `captions.srt`, `thumbnail.jpg`, `share-copy.txt`. Tell the user the exact paths at the end.

## Quality bar for promos (from the user's feedback on the first video)

- Dynamic, not a slideshow: kinetic type, 3D-tilted UI, cursor clicks, counters, drawn flows, zoom-through or wipe transitions, music on a beat. Full recipe in `references/storyboard-and-style.md` ("Product Promo recipe").
- Detailed: one scene per real feature with the real workflow shown, plus the company (who built it, industries, platform trust). 60 s is the default promo length; add 15 s and 30 s cuts on request.
- Logo and brand exact: rebuild the real header lockup, compare with the site screenshot.
- Default language is English with an Indian-English voice unless the user asks for Hindi or Hinglish; a Hindi look needs a real reason.
- Voice: ask per video. Sarvam gives the most natural Indian voice; say plainly that the free voice is less human, and that nobody here can judge it by ear.

## What makes it eye-catching (short version)

Full rules in `references/storyboard-and-style.md`. The ones that matter most:

- The first 1.5 seconds show motion and one bold idea. No logo intro, no greeting.
- One idea per shot. Something changes on screen every 1 to 3 seconds.
- Zoom into the real thing that proves the claim (the number, the button, the chat reply), big enough to read on a phone.
- Shots turn into each other (a card becomes the next screen); avoid plain fades.
- Sound is designed: voice first, music under it, a small effect on every visible action.
- End with one clear action and the brand, held long enough to read.

## When the user wants more

| They ask for | Do |
|---|---|
| Another language or ratio | New script file and new `exports/<language>-<ratio>/` folder. Reuse build, re-time to the new voice. |
| A different voice (male/female, other tone, other language) | `voice.mjs sample` for choices, then `voice.mjs render ... --out audio-<name>` and `build_video.mjs <dir> --audio audio-<name> --render render-<name>`. Scenes re-time themselves. Regenerate the music with the `--hit` times the build prints. New `exports/<language>-<ratio>/` folder. |
| Better 3D / cinematic | `references/real-screens-and-3d.md` section 2 (Blender, optional). |
| A series (one feature per video) | New video folder per feature, same `brand/` and style spec so they match. |
| "Like this video" | Step 3 with the reference. Match style, never content, faces, voices or logos. |
| Talking-head footage | Out of scope for now. Overlays on footage: `/hyperframes` `references/overlays.md`. |
| Notes on a render | Apply by shot number, back up `build/` first, re-check only the changed shots, save as a new version. |

## Files

| Path | Use |
|---|---|
| `scripts/preflight.mjs` | Hardware, tools, self-healing `--fix`, render profile |
| `scripts/fetch_assets.mjs` | Auto-fetch internet hooks, Iconify SVGs, Openverse/Wikimedia/Pexels stock, HyperFrames blocks |
| `scripts/new_project.mjs` | Create `projects/<company>/` and `videos/<NN-name>/` |
| `scripts/analyze_reference.mjs` | Measure a reference video, make a contact sheet |
| `scripts/voice.mjs` | Voice lines to `voice.wav` + `timeline.json` (Sarvam, ElevenLabs, free neural, or clean the user's own recording) |
| `scripts/music.mjs` | Royalty-free beat-grid music bed and SFX (whoosh, riser, hit, click) |
| `scripts/build_video.mjs` | `template.html` + `timeline.json` to render-ready projects for any platform or ratio (`--ratio reels,youtube,instagram-feed,21:9,1080x1350`; `--list` shows platform names; `assets/presets.json`) |
| `scripts/render_all.mjs` | Render every built ratio one by one, loudness-normalise, thumbnail, `captions.srt`, QC into `exports/<lang>-<ratio>/` |
| `scripts/capture_screens.mjs` | Real screenshots and screen recordings of a site, local app or logged-in app (the user signs in) |
| `scripts/blender.mjs` + `assets/blender/scene3d.py` | Optional 3D phone/laptop/grid/logo layers rendered with Blender |
| `scripts/extract_pdf_images.py` | Pull UI screenshots out of a product PDF |
| `assets/hooks.json` | Curated high-retention opening hook recipes |
| `assets/explainer-example/` | A finished 60 s concept explainer with no product (how the internet works): packets, drawn routes, sorting, scramble. Copy it for educational topics; build with `--crop 1480` for tall ratios |
| `assets/motion-kit.js` | Motion helpers: kinetic text, counters, drawn lines, cursor, 3D float, push-in |
| `assets/promo-example/` | A finished 60 s promo to copy from (template, groups, sfx) |
| `scripts/qc_video.mjs` | Technical check of a finished file |
| `scripts/motion_score.mjs` | Motion per second of a finished video (`--min 1.2`, `--csv`). Aim for an average above 2.5 and no near-static seconds; static stretches mean "boring" |
| `references/self-healing.md` | Automatic setup, CUDA/NVENC, OOM, check, and QC recovery playbooks |
| `references/hooks-and-graphics.md` | Guide for auto-fetching hooks, icons, stock media, and registry blocks |
| `assets/fonts/` | Open fonts incl. Noto Sans Devanagari for Hindi on screen |
| `assets/sfx/` | Sixteen small UI sounds, free to use |
