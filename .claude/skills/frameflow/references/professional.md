# Custom HyperFrames production

Use FF pro for commands and the main skill for script, language, consent and approval decisions. Apply product-specific guidance only to product films.

### Step 0 · Preflight, self-healing, and render profile

Run `FF pro`. It downloads and installs whatever is missing into `tools/` with no questions asked (ffmpeg, Python venv, `edge-tts`, `pypdf`, `pillow`, `yt-dlp`, `hyperframes`, and its Chrome), and probes NVENC. The launcher prepares Node and uv when needed. `--with-whisper` adds openai-whisper (1-3 GB; only when the user needs to time their own recording or a reference video). Never install Blender for the user. Follow `references/self-healing.md` whenever any setup, check, or render step fails—repair and retry before stopping. Then tell the user in two lines: what the PC is, and the quality you will render. Do not ask them to choose unless the profile says the PC is low-spec.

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

Write the script yourself from the facts, hitting the goal, in the requested language(s). If the user supplied a script, still run the polish pass in `references/script-and-language.md` (current assistant, real-world or funny hook, facts untouched) and list the changes. A 9:16 and a 16:9 cut can share one script but not always one shot list. Show word count against the length budget.

### Step 5 · Storyboard

One table, one row per shot: time, what the viewer sees, how it moves, on-screen text, voice line, sound, how it turns into the next shot. Plus a one-line style summary and a contact sheet of key frames if cheap to make. This is the cheapest place to change anything, so wait for approval.

### Step 7 to 9 · Build, check, deliver

Follow `references/build-qc-deliver.md`. Every video gets its own folder: `projects/<company>/videos/<NN-name>/` with `exports/<language>-<ratio>/final.mp4`, `captions.srt`, `thumbnail.jpg`, `share-copy.txt`. Tell the user the exact paths at the end.

## Quality bar for promos (from the user's feedback on the first video)

- Dynamic, not a slideshow: kinetic type, 3D-tilted UI, cursor clicks, counters, drawn flows, zoom-through or wipe transitions, music on a beat. Full recipe in `references/storyboard-and-style.md` ("Product Promo recipe").
- Detailed: one scene per real feature with the real workflow shown, plus the company (who built it, industries, platform trust). 60 s is the default promo length; add 15 s and 30 s cuts on request.
- Logo and brand exact: rebuild the real header lockup, compare with the site screenshot.
- Match the language and regional voice to the brief.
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
| Talking-head footage | Use local clip scenes with the original dialogue track, or compose timed HTML overlays for burned-in captions. |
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
