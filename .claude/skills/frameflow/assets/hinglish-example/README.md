# Hinglish camera-world example (UPI payment explainer, 63.5 s)

Template for `build_video.mjs`: one continuous camera over a night-city world, a 3D phone, a payment request that flies bank -> NPCI -> bank, step tracker, overlays, recap with confetti.
Copy `template.html`, `groups.json`, `sfx.json` into `videos/<NN>/build/` and `lines.json` into the video folder. Fonts and `grain.png` go in `build/assets/` (Inter, Plus Jakarta Sans, Noto Sans Devanagari for the rupee sign; grain: ffmpeg noise).
`lines.json`: `text` = Roman Hinglish caption, `tts` = Devanagari for the voice.
Names, amounts and the QR are illustrative. Build with `--ratio youtube,reels --crop 1480`.
