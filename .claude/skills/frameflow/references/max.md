# Creative review and production tools

FF means the absolute bundled launcher from SKILL.md. Commands below run from the user's workspace.

## Review before delivery

1. Identify the audience, message and visual proof. Write alternative hooks with the same facts. Include only safe substitutions in a scene's `alternatives` string array. Set `locked: true` for exact lines, signed-off shots and transcript excerpts. Never paraphrase direct quotes. When editing a finished project, lock untouched scenes for the review. Set project `lockColors: true` for fixed brand colors.
2. Run `FF review DIR`. It renders a preview, samples motion and luminance, checks text contrast, repetition, wording and pace, then tests changes for up to three passes. It can choose an approved shorter line when no narration or separate caption is present, adjust colors or vary repeated default graphics. It preserves the source in history/ and writes the selected project to project.json. The score is a heuristic. The generic opening and filler checks use English patterns. Reading speed and contrast checks are independent of those patterns.
3. Read review/report.json and inspect the selected pass's sheet images at review/pass-N/sheet-1.jpg and subsequent pages. Watch transitions and listen when tools allow. Check the first two seconds, factual support, pacing, text clipping, chart meaning, identity continuity, actual audio alignment and ending. Look for image crops that hide the subject or bland illustrations where real evidence is available. Visual metrics cannot establish truth or taste.
4. If a problem remains, make the smallest helpful revision and repeat the review. Compare the changed shots against the previous project snapshot. Use at most two assistant-led revision cycles. Stop if issues are resolved, further changes would be subjective, or quality stops improving. Never trigger a paid retry automatically. Do not rewrite locked text, replace footage without cause or alter recorded speech. Report unresolved tradeoffs, especially when a requested constraint prevents a repair.
5. Use `FF render DIR` for delivery. This also runs automatic review. Read the final report and check the export. `FF edit DIR` writes editor.html next to the project with preview playback, shot seeking, reordering, duration, copy, visual, theme and ratio controls. Save project.json before rendering again. Playback reflects the last render. Open only trusted local projects.

## Character and art direction

Use Pip, an original animated robot, for an optional recurring presenter. Keep its shell color constant across shots. It blinks, hovers, gestures and uses audio energy for mouth movement with a voice track. This is amplitude animation, without phoneme alignment. Keep proof visible by alternating the presenter with a diagram, B-roll or footage.

```json
{"id":"opening","visual":"pip","pose":"think","shell":"#ff994e","seconds":3,"text":"Why do stars twinkle?"}
```

Other poses are wave and point. For a different character, use a consistent user-provided or generated reference sheet and approved local images or clips. For images and clips set `focus: [0.8,0.5]` to bias a crop right. Each axis ranges from 0 to 1. Set offset in seconds for clip starts.

## Brand, templates and footage

- `FF brand DIR studio` stores brand, colors, style, character, language, tone and bpm under FRAMEFLOW_HOME/brands/studio.json. Save approved preferences only. Set `brandId: "studio"` in a new project. Explicit settings override saved defaults. The project can use `character: {"shell":"#ff994e"}`.
- `FF templates` lists local designs. `FF template DIR pip` initializes a new project. Other starters are lesson and launch. Run review before editing. Use `FF market` to browse the public GitHub examples, `FF market owner/repo name` to import one, or `FF import name file.json` for a local data-only template. Remote repositories use examples/NAME.json on their default branch. Review provenance, text and rights before use. Import omits media paths and executable instructions. Publish only with permission.
- Use `FF pro fetch_assets.mjs images --query "night sky" --out DIR/assets` or supply licensed local files. In assets/assets-manifest.json list entries like `{"file":"stars.jpg","tags":["night","sky"],"license":"owned"}`. Set `broll: "night sky"` on a scene without a visual. The matcher ranks tag and filename overlap and records choices in review/broll.json. Inspect the license and chosen shot. Remove the selected image or clip to rematch. Clips replace the visual and use sidecar captions.
- For paid generation create a scene with `generate: {"kind":"image","prompt":"..."}` or kind video. Obtain approval for the exact shot, provider, prompt and cost before `FF generate DIR ID --approve-cost`. Uses FAL_KEY from the environment and fal.ai FLUX Schnell or Wan 2.2. The job ticket allows polling to resume. Check provider billing after ambiguous submission errors. Never put credentials in the project. Use host generation or original local graphics if unavailable.

## Repurpose

- `FF transcript DIR recording.mp4 segments.json` accepts Whisper or WhisperX segments with start, end and text. Without JSON the launcher provisions Whisper and runs local transcription, which requires a large download. Use legitimate recordings. Confirm the transcript and edit on complete thoughts. Silence between segments stays with the preceding shot.
- `FF shorts DIR 30 3` ranks contiguous, non-overlapping scene windows, up to three cuts capped at 30 seconds each. It crops to vertical and trims separate voice and music tracks. Inspect shorts/batch-*/cuts.json, each editable cut, subtitles and exports. Verify subjects stay visible and excerpts retain context. If no scene fits, split the source on natural pauses first. This uses scene boundaries rather than speaker tracking.
- For a launch from a codebase, derive claims from real feature behavior, run its preview, capture the task from start to result, and cut a short vertical version. Never reveal local secrets or private data.
