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
