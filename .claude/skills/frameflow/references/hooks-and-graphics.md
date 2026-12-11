# Fetching hooks, icons, B-roll, and motion blocks from the internet

Use `scripts/fetch_assets.mjs` so videos get dynamic hooks, crisp SVG icons, verified stock graphics, and ready-made HyperFrames components without manual asset hunting or unverified licences.

## 1. Hooks (first 1.5 to 3 seconds)

Get curated hook patterns matched to the topic, or pull live trending video references from YouTube with `yt-dlp`:

```bash
node .claude/skills/frameflow/scripts/fetch_assets.mjs hooks --topic "whatsapp crm" --count 4 --out projects/<co>/videos/<NN>/review
# With live YouTube hook research (no API key needed):
node .claude/skills/frameflow/scripts/fetch_assets.mjs hooks --topic "whatsapp crm" --live --count 5 --out projects/<co>/videos/<NN>/review
```

- Patterns come from `assets/hooks.json` (chaos-to-logo collapse, counter shock, cursor instant action, before/after wipe, continuous camera, social question interrupt).
- Add `--download` with `--live` to pull top reference clips into `<out>/refs/`, then measure them with `scripts/analyze_reference.mjs` (`reference-video.md`). Never copy a reference's footage, logos, faces, or voice—only its pacing and structure.

## 2. SVG icons (Iconify, no API key)

Fetch crisp vector icons directly into `build/assets/icons/`:

```bash
node .claude/skills/frameflow/scripts/fetch_assets.mjs icons --query "whatsapp,rocket,shield,clock" --out projects/<co>/videos/<NN>/build/assets --limit 2
```

- Every downloaded icon is logged with its source URL and collection licence in `build/assets/assets-manifest.json`.
- Prefer SVGs over raw Unicode emojis when rendering product UI or feature callouts.

## 3. Stock images & B-roll

Free commercial-friendly images (Openverse + Wikimedia Commons, no API key required):

```bash
node .claude/skills/frameflow/scripts/fetch_assets.mjs images --query "modern office team laptop" --out projects/<co>/videos/<NN>/build/assets --limit 4
```

Optional HD stock MP4 B-roll when `PEXELS_API_KEY` is set in the user's environment:

```bash
node .claude/skills/frameflow/scripts/fetch_assets.mjs video --query "smartphone typing cafe" --out projects/<co>/videos/<NN>/build/assets --limit 3
```

### Verification rule (before placing in video)
1. **Inspect visually**: Open downloaded stock images or extract a frame from stock B-roll and confirm it matches the line, has no watermarks, and respects privacy/brand tone.
2. **Attribute in `REPORT.md`**: Copy the licence, author, and source URL from `build/assets/assets-manifest.json` into `REPORT.md` (and credit CC BY items in `share-copy.txt` if required by the licence).

## 4. Ready-made HyperFrames blocks (450+ components)

Before hand-coding any complex transition, chart, HUD, glitch, grain, or 3D background:

```bash
node .claude/skills/frameflow/scripts/fetch_assets.mjs blocks --query "bar chart race"
# Then inside render/ or build/:
npx hyperframes add <block-name> --json
```

**Tested (448 items in the catalog, `blocks --query` works offline):**
- `hyperframes add <name> --dir <videoDir>/build --no-clipboard` writes `build/compositions/components/<name>.html`; `build_video.mjs` copies `build/compositions` into every `render/<ratio>/`.
- Two kinds: a *component* is a demo card or a sub-composition (`<template>`), a *block* is a finished 5-24 s scene. Mount either with a host clip in the template: `<div data-composition-src="compositions/components/<name>.html" data-start="{{start:G2}}" data-duration="4" data-track-index="30"></div>`. Opening the file on its own renders blank; it must be mounted.
- Useful finds: `device-frame-stage` (phone/tablet frame with an empty screen slot for your UI, authored at 390x844), `multi-device-splay`, `confetti`, `count-up`, `caption-pill-karaoke`, `transitions-*` (scale, push, radial, grid, distortion), `starfield`, `data-chart`, `bar-chart-race`.
- Limits: the files load GSAP and Google Fonts from a CDN, so render needs internet unless you copy them into `build/assets`; many components are 760x428 demo cards that need resizing; `device-frame-stage` is plainer than our hand-built phone. Use blocks for charts, transitions and particles; keep our phone and camera for hero shots.
- Safety: they are third-party HTML/JS. Read the file (grep for `fetch(`, `eval(`, external `src`) before using it; the four tried had only the CDN GSAP/fonts.
- Not yet tried: a block inside a full FrameFlow build (only `device-frame-stage` mounted in a test project).

