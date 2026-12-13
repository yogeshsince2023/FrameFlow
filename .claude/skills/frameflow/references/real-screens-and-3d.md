# Real screens and the optional Blender 3D layer

## 1. Show the real product (always do this first)

A promo that shows a made-up dashboard fails the "real product" rule. Get real pixels in this order:

| Source | How | Notes |
|---|---|---|
| Public website | `node scripts/capture_screens.mjs <url> --out build/assets --pages ",features,integrations" [--scroll 8] [--full]` | Sharp PNGs at the video size (`--dpr 2` for 4K crops). `--scroll N` records an N-second smooth scroll to MP4 (needs ffmpeg on PATH). In bash on Windows write the home page as `","`, never a lone `/` (Git Bash turns it into a Windows path). |
| Local dev app (`http://localhost:3000`) | Same command. | Seed demo data first. |
| App behind a login | `node scripts/capture_screens.mjs <app-url> --out build/assets --headed --login` | A visible Chrome window opens. **The user signs in themselves** and presses Enter; no password is ever typed or stored by the skill. The session lives in `.browser-profile/` (git-ignored). Add `--steps steps.json` to click through the product and record it. |
| Feature PDF or deck | `python scripts/extract_pdf_images.py <pdf> <outdir>` | Often low resolution: use them as small tilted cards, not full-screen. |
| User's own screen recording | The user records (OBS, Win+G) and gives the MP4. | Best quality. Trim and crop with ffmpeg, then use as a `<video>` layer. |

`steps.json` example: `[{"goto":"/inbox"},{"wait":800},{"click":"text=Assign"},{"shot":"assign"},{"record":"start","name":"flow"},{"scroll":500},{"record":"stop"}]`.

**Remove personal data before the shot, not after:** `--blur ".email,.phone,.customer-name"` and `--hide ".cookie,.chat-widget"`. Then look at every capture. Real chats, phone numbers and customer names must not reach a video. A screenshot that contains them is replaced or covered, even when it is dim or small in the final frame (this happened once: an inbox screenshot with phone numbers was in a dimmed background grid and had to be swapped).

Ask the user for access in the brief: "May I capture your live app? I can open a window; you sign in, I never see the password." If they say no, use the PDF and site captures and say so in the report.

## 2. Blender (optional, better 3D)

Browser CSS 3D is the default and needs nothing. Blender adds real lighting, reflections, bevels and camera moves on device mockups, screen walls and logo emblems. Use it when the user has Blender or the brief asks for "cinematic" or "3D".

Ask once: "Do you have Blender installed (free, blender.org, 4.x)? If yes I can render real 3D phone/laptop mockups, a screen-wall fly-through and a logo emblem." If they do not, continue without it and do not nag.

```
node scripts/blender.mjs detect
node scripts/blender.mjs render --mode phone  --image build/assets/mobile.png --out build/assets/3d-phone --preview   # 30 frames at 960x540 first
node scripts/blender.mjs render --mode laptop --image build/assets/home.png   --out build/assets/3d-laptop
node scripts/blender.mjs render --mode grid   --image a.png --image b.png --image c.png --out build/assets/3d-grid
node scripts/blender.mjs render --mode logo   --image build/assets/logo.png --accent F6B817 --out build/assets/3d-logo
```

Output per run: transparent PNG frames, `layer.webm` (VP9 + alpha) and `layer.mp4`. Put the webm in the HyperFrames scene as `<video muted playsinline data-start data-duration data-track-index>` above the background and under the headline. Always preview first (`--preview`), look at a frame, then render full quality. Render at most one Blender job at a time; Eevee on a laptop GPU takes seconds to a minute per clip.

Other routes the user may prefer: the **Blender MCP** add-on (community project `blender-mcp`): the user starts its server inside Blender and connects it to their assistant. The assistant then builds the scene live. Only suggest it, never install add-ons or run downloaded code for the user without asking. Their own `.blend` file works too: `blender -b file.blend -P scene.py`.

**Honest status:** `scene3d.py` was written for Blender 4.x and syntax-checked, but it has not been run on a machine with Blender. The first run on a new machine may need small fixes; say so and show the preview frame before using it.

## 3. When a capture is missing or poor

Rebuild the screen faithfully in HTML (copy the real labels, colours, stage names) and label any invented number "Sample data" on screen. Say in the report which screens are real captures and which are rebuilds.
