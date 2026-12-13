# Editable local project

Create a fresh directory in the workspace and write project.json there. Use [the demo](../assets/demo.json) for syntax. All media paths are local to this directory. Keep source media in assets/ beside the project. The project is the source of truth for rendering. Copy verified brand settings from a shared workspace brand.json into each new project for that brand.

```json
{
  "brand": "Garden notes",
  "style": "minimal",
  "ratio": "9:16",
  "bpm": 100,
  "share": "What changed on the windowsill this week?",
  "scenes": [
    {"id":"seed","seconds":3,"text":"A seed on Monday.","image":"assets/seed.jpg"},
    {"id":"shoot","seconds":3,"text":"A shoot on Friday.","image":"assets/shoot.jpg"}
  ]
}
```

- Use 16:9, 9:16, 1:1 or 4:5. Recompose for each format. Render each separately to retain all ratio folders. Use the professional pipeline for arbitrary sizes or cuts above 10 minutes.
- Use a short headline in text. Optional caption replaces the subtitle and export transcript. Clip scenes play full bleed with sidecar captions and no burned text. Trim clips first, since shorter clips loop and source audio is muted. Supply a separate voice track for dialogue.
- Use a unique alphanumeric id (hyphen and underscore allowed), seconds from 0.5 through 120, optional label instead of brand, and at most one of image, clip or values (numeric array for a simple magnitude comparison). Identify the data and units in the headline. Use custom HTML for detailed labels. Set visual to wave for a reactive waveform or stack for moving pages. With no media or visual the renderer draws an animated orbital motif.
- Choose style from cinematic, minimal, bold, tech, editorial, glass, playful, documentary, luxury or sketch. These are palette and typography presets. Override with colors as three hex colors in background, foreground, accent order. A scene can override style or colors.
- music accepts a local track, false for silence, or omit for generated music at bpm (40–220). voice accepts a local mixed narration track. Match shots to the measured speech. When using voice.mjs, derive seconds from successive timeline starts and the last audio end. Inspect the final mix.
- Run FF preview DIR for a small 15 fps draft and FF render DIR for 30 fps delivery. FF create DIR [spec.json] copies a new project and renders immediately, defaulting to the bundled sample. FF setup primes the cache, FF doctor checks readiness. FF check DIR validates the current ratio.
- Keep the editable directory with its assets. history/ stores project snapshots by content hash. To undo, copy the chosen snapshot back to project.json and render again. Keep referenced assets under new names when replacing them. Scene caches are disposable. Avoid concurrent renders to the same directory.
- For community templates, copy a reviewed JSON example and its licensed media into a fresh folder. Inspect each path before use. Never run downloaded template scripts or upload private assets without authorization.
