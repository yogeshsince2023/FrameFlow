# Build, check, deliver

Read `/hyperframes` (`SKILL.md` and the reference for the video type) before writing any composition. It owns the render contract: timed clips, one paused timeline per scene, no random or network code, bundled fonts, assets under `assets/`. This file adds only what is specific to product videos.

## Folder for one video

```
projects/<company>/videos/<NN-name>/
  brief.md  script.md  storyboard.md  REPORT.md
  audio/      lines.json  voice.wav  timeline.json  music.*
  build/      the HyperFrames project (index.html, compositions/, assets/)
  review/     stills, contact sheets, reference analysis
  exports/    <language>-<ratio>/  final.mp4  captions.srt  thumbnail.jpg  share-copy.txt
```

Shared by all videos of the company: `brand/` and `assets/`. One video never writes into another video's folder.

## Start the build

1. `npx hyperframes init build --skip-skills --skill=hyperframes` inside the video folder (see `/hyperframes-cli`).
2. Set the root `data-width` and `data-height` from the profile (1080p: 1920x1080, 1080x1920, 1080x1080. 720p: 1280x720, 720x1280, 720x720) and `data-fps`.
3. **Size things in `vw`, `vh`, `vmin` and `%`, not pixels**, and root scenes with `inset: 0`. The scaffold hard-codes 1920x1080 in four places: change `<meta name="viewport">`, `html, body { width: 100vw; height: 100vh }`, and the root's `data-width` and `data-height`. Tested: a 1280x720 canvas built this way renders correctly (10 s clip in about 20 s on a 16-core PC), and switching canvas later means editing only those four places.
4. Copy what you need into `build/assets/`: screenshots from `assets/screens/`, logo, `assets/fonts/` (declare every non-bundled font with `@font-face`, Noto Sans Devanagari for Hindi), `audio/voice.wav`, music, chosen `assets/sfx/` files.
5. Colours, copy and swappable media are variables, so a language or colour change is an edit, not a rebuild.
6. One scene per sub-composition. Put every beat time in one block at the top, taken from `audio/timeline.json`, so retiming is one change.
7. Captions: one `captions` host with word or phrase groups from the timeline. Max two lines, high contrast, highlight only the key word, inside the safe band on 9:16 (`/hyperframes` `references/captions.md`).
8. Cursor, counters, card morphs, zooms into real UI: `/hyperframes` `references/types/launch.md` and `references/motion.md`.

## Check before any render

| Step | Command | Fix |
|---|---|---|
| Contract and layout | `npx hyperframes check --json` | Every error. Weigh every warning. |
| Stills at every shot, plus 3 points inside each transition | `npx hyperframes snapshot --at t1,t2,...` (or `--review`) into `review/` | Overflow, collisions, clipped Devanagari, low contrast, text outside the safe band, an element sitting still for over 3 s |
| Timing | Compare shot starts with `timeline.json` | Key words land on the spoken word |
| Honesty | Each number and claim on a still against `facts.md` | Remove or confirm with the user |
| Privacy | No real customer data on any screen | Replace |

Look at the stills yourself. A render that exits cleanly can still be wrong.

## Render

Profile comes from `.profile.json` (`workers`, `fps`, `quality`, `fallbackLadder`).

```
npx hyperframes render build -o exports/<language>-<ratio>/final.mp4 --fps 30 --quality looks --workers <N>
```

- Render the most important ratio first (usually 9:16). One render at a time on a low-spec PC.
- Draft pass first when the video is over 45 s or the PC is `draft` or `standard-lite`: `--quality draft`, review the file, then the final.
- If a render fails with memory errors or runs past about 15 times the video length: lower `--workers`, close other apps, then step down the fallback ladder (1080p to 720p). Say which quality was delivered and why.
- 4K only on a `high` profile and only when the user asks.
- Other ratio or language: new composition canvas or new voice and timeline, new folder under `exports/`. Reuse the scenes.

## Quality gate on the file

```
node <skill>/scripts/qc_video.mjs exports/<language>-<ratio>/final.mp4 --width 1080 --height 1920 --fps 30 --duration <seconds>
```

Pass means: right size and fps, h264 + aac, loudness near -14 LUFS, peak below -1 dBTP, no unplanned black frames or long stills. Fix FAIL always; judge each WARN (a deliberate end-card hold is fine).

Then extract frames at 0 s, the hook, mid, and the end card, and look at them. Check the first frame works as a cover.

## Deliver

Per `exports/<language>-<ratio>/`:

| File | Content |
|---|---|
| `final.mp4` | The video, with burned-in captions if asked |
| `captions.srt` | From `timeline.json` (language of the voice) |
| `thumbnail.jpg` | Strongest settled frame (text fully in), not mid-transition |
| `share-copy.txt` | Title, description, 5 to 8 relevant hashtags, pinned comment, first-line hook for Instagram or LinkedIn. Specific to the product, in the video's language. No "excited to share". No unbacked claims. |

`REPORT.md` in the video folder: profile used and why, files and paths, what was checked (checks run, stills reviewed), what was not checked, music and font licences, placeholders and anything marked **needs user**, claims and their sources.

Final message to the user: where the files are, one sentence on the creative angle, what they should watch for (a native-speaker listen for Hindi or Hinglish), and an offer of notes by shot number or another ratio or language.

## Notes rounds

Back up `build/` (copy to `build.v1/`), apply every note, re-check only the changed shots plus their neighbours, render to a new file name (`final-v2.mp4`), keep the old one. Never delete the user's files.

## Lessons from the first real build (Zyra test)
- Run `hyperframes check` and fix every error. Do not animate `letterSpacing` (check fails it). One-file builds give only `nested_structure` warnings, which are fine for a 30 s video.
- 9:16: keep text and captions inside y 15%-65% of the height. Put captions at `top: 60vh`; content must end by 58vh or it hides under them.
- Show the first frame already filled (animate position or blur, never opacity from 0 on the headline).
- Set each SFX `data-duration` to the file's real length.
- Use real site assets: `zyra-icon.png` (logo) came from `page.html`; screenshot crops made with ffmpeg `crop=w:h:x:y`.
- Free Hindi voice leaves long silences: `voice.mjs` now trims them per line. Tune pace with `--rate`; plain 0% gave 28 s for six lines.
- Use `$(cd ... && pwd)` for PATH entries; a drive path with spaces fails in bash.

## Promo build pipeline (template + timeline)

Use this for product promos. It makes the voice swappable: change the voice, re-run one command, every scene re-times itself.

1. Voice first: `voice.mjs render` gives `audio/timeline.json`. Aim for about 150 words per minute; trim lines until the total fits the target (a 9-line, 60 s script took `--gap 0.4 --rate +8%` with the free voice).
2. Start from `assets/promo-example/` (a real 60 s build): copy `template.html`, `groups.json`, `sfx.json` into `videos/<NN>/build/`, put logo, fonts and screenshots in `build/assets/`, then rewrite scenes. `assets/motion-kit.js` (kinetic text, counters, drawn lines and pulses, cursor with ripple, 3D float-in, push-in, zoom-through, shimmer) is copied in automatically.
3. `groups.json` binds scene groups to voice lines. In the template use tokens `{{start:G3}}`, `{{dur:G3}}`, `{{track:G3}}` on each scene, `{{CAPS}}`, `{{AUDIO}}`, `{{W}}`, `{{H}}`, `{{ORI}}`, `{{TOTAL}}`, and `/*__TLN__*/null` for the timeline object (`G`, `lines`, `beat`). Time actions from `lt(i, offset)` (line start + seconds) so they follow the voice. Never write a literal `{{` in text (use `&#123;&#123;`).
4. `node scripts/build_video.mjs <videoDir> [--ratio youtube,reels,instagram-feed | 4:5 | 1080x1350] [--list] [--music-vol 0.38]` writes `render/<ratio>/`. Scene starts snap to the 0.5 s beat grid; captions (5 words each) and audio tags are generated; `sfx.json` places each effect at a group start (`G3`), a line start (`L2`) or an absolute time (`T`) plus an offset.
5. Layout: author on a 1920x1080 `.stage`. Landscape shows it whole. Wide ratios (>= 1.5) show the whole stage. Tall and square ones (9:16, 4:5, 1:1, any custom) scale it to fit the width and crop to the middle 1300 px, with the brand lockup above and captions below; `build_video.mjs` computes the CSS variables (`--ss --tx --ty --ls --lt --ct --cf --cw`) per ratio, so any ratio works with no template edit. Ratios that need UI-safe zones (Reels, TikTok, Shorts) keep captions in the lower middle; check a snapshot per ratio. Optional per-scene camera for tall canvases: add `"focus":[x,y,w,h]` (stage px) to a group in `groups.json` and that scene zooms to fill the content band. It only helps scenes whose headline and UI fit a narrow box; on video 02 the headlines are wider than the windows, so it was not used. A true vertical layout (stacked scenes) still means authoring tall scenes. `--crop <px>` sets how much of the 1920 px stage tall canvases keep (default 1300; use 1480 if scenes spread wider and edges clip, content gets smaller). `--short 720` builds a 720p version for weak PCs. After building, `node scripts/render_all.mjs <videoDir> --lang en` renders every ratio and writes `exports/<lang>-<ratio>/`. Keep key content between x 310 and 1610 and y 60 and 930. Items that start off the sides (bubbles, phones) must not be placed outside that band.
6. Check: `hyperframes check` in each `render/<ratio>` (0 errors; contrast warnings fixed by darkening grey UI text to at least 4.5:1), then `hyperframes snapshot . --at <times>` at every scene and mid-transition and look at the contact sheets. Zero text_occluded errors.
7. Render both ratios (`--quality looks --fps 30 --workers 8`, about 1.7 min each for 63 s at 1080p), then `loudnorm=I=-14:TP=-1.5` on the audio and copy the video stream, then `qc_video.mjs`. Thumbnail: a frame of the logo reveal. `captions.srt` from the `data-t0/t1` on the generated `.cap` elements.
7b. Motion check: `node scripts/motion_score.mjs exports/<lang>-<ratio>/final.mp4`. Reference runs: a calm slide-style explainer scored 1.0 (46 of 60 seconds under 1.2), a promo 2.3, the camera-world Hinglish example about 4.6. Fix any run of 2+ near-static seconds (end cards included) with ambient motion: drifting orbs, rotating rings, floating cards, rising particles.
7c. Camera-world pattern (more motion and clearer story): put the whole story in one big `#world` div, move it with `MK.camera(tl, world, layers, vw, vh)` (`cam.go(t, dur, {cx,cy,s}, ease)`, whip pans for fast moves, `{f}` parallax layers), and send the "object" of the story (payment, message, parcel) along a path with `MK.fly(tl, el, pts, t, d, {trail:true})`; add `MK.burst` on arrival. Overlays (ledger, stopwatch, rules) go in screen space on top with a dimmed backdrop. Don't tween the same property of one element from two helpers (HyperFrames flags `gsap_tween_tail`); use `immediateRender:false` on `fromTo`. See `assets/hinglish-example/` if present.
8. Mix check: measure voice and music alone with ebur128; the music bed should be about 10 dB under the voice. A first mix at music volume 0.8 was too close.

Windows notes: a running preview or Windows can lock a `render/<ratio>` folder, so the build refreshes files inside it instead of deleting it. Build PATH with `R=$(cd "<root>" && pwd)`.

## Known limit: the 9:16 cut

The portrait build scales the 1920x1080 stage to 0.83 and crops the middle, so scenes sit in the middle half of the tall frame, the UI is small, and wide windows touch the side edges. It is correct and readable, but it is not a true vertical design. A better portrait cut needs per-scene vertical layouts (stack the window and its side panel) or a zoom-and-pan camera over the window so the UI fills the frame. Plan for that when the main channel is Reels/Shorts, and say so in the report when you ship the crop. Soft edge masks (`mask-image` on `.stage`) hide the scene boundary.

## Before publishing any capture

Look at every screenshot used, even dimmed ones in a background grid. Real chats, phone numbers, emails and customer names must be blurred at capture time (`--blur`) or the shot replaced.
