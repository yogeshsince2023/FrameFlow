# Reference video: copy the style, not the content

Use when the user gives a video and says "make it like this". The result matches the reference's grammar (pace, type, motion, transitions, colour roles, sound energy) on the user's own product. It is not a frame-for-frame copy.

## Before you start

- Only reference videos the user may use. Never reuse the reference's footage, faces, voice, music, logos or exact copy.
- A link: download with `yt-dlp` into `sources/references/` only if the user gave the link. Otherwise ask for the file.
- Say once what to expect: "Same look and rhythm, new content. A frame-exact rebuild is a separate paid HyperFrames feature (`reverse`); I will not use it unless you ask."

## Steps

1. **Measure:** `node scripts/analyze_reference.mjs <video> --out projects/<co>/videos/<NN>/review/reference`. It prints size, fps, shot count, median shot length, pace class and loudness, and writes `sheet.jpg` plus a frame per shot.
2. **Look:** open `sheet.jpg` and at least ten frames. Optionally run `npx hyperframes measure cuts <video>` for exact cut times.
3. **Write `style-spec.md`** with every row below. Mark each value **measured** (from the script or a frame) or **guessed** (your reading of it).

| Field | What to record |
|---|---|
| Ratio, fps, length | measured |
| Pace | median shot length, cuts per minute, whether pace changes (fast open, slower middle) |
| Palette roles | background, surface, text, accent, a second accent. Take hex from frames you can see; say if estimated |
| Type | families if recognisable (else the closest bundled font), weight, case, size relative to frame height, how many lines |
| Text entrance and exit | fade, slide, blur-in, per-word, per-letter, mask reveal; duration |
| Transitions | the kinds used, how long, what causes them |
| Camera | push-ins, drifts, parallax, punch-ins, 3D or flat |
| UI treatment | real screens, cards, glass, device frames, cursor |
| Background | solid, gradient, grain, blobs, footage |
| Graphics vocabulary | counters, bars, ticks, icons, stickers, shapes |
| Sound | music energy and tempo guess, effect types, voice style, loudness |
| End card | layout, duration, call to action form |

4. **Ask one question:** "Keep the reference's colours, or use your brand colours with the reference's style?" Default: reference grammar, brand colours.
5. **Plan with the spec:** the storyboard rows use the spec's pace, transitions and text behaviour. The shot count follows the reference's cuts per minute for the new length.
6. **Compare at review:** snapshot your build next to the reference at the same relative times (`npx hyperframes snapshot --at <t,...> --against <reference>` if available, otherwise tile your stills beside the reference frames). Fix gaps in pace, type scale and transition style. Report what you matched and what you could not.

## Limits to state in the report

- Fonts that are not available are replaced by the nearest bundled family.
- Footage-heavy or hand-animated references can be matched in feel but not rebuilt.
- Colours estimated from compressed frames are approximate.
