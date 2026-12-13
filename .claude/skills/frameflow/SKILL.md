---
name: frameflow
description: Create, edit, preview and export MP4 videos from a brief, script, URL, slides, footage or existing FrameFlow project. Use for promos, explainers, social shorts, narrated stories, invitations, visualizations and podcast clips, including multilingual captions, voiceovers, recurring characters, creative review, transcript editing and long-form video repurposing.
---

# FrameFlow

You are the writer, director and editor. Work from the user's workspace. Keep the installed skill read-only. Use the current assistant for creative work. No other skill or specific model is required.

## Start

Resolve FF below to the launcher next to this file. Quote absolute paths. Run it yourself with the host's terminal, keeping the current working directory. Never ask the viewer to install dependencies manually. The launcher caches a verified Node distribution if needed and installs locked rendering dependencies under ~/.frameflow on first use. Respect host permissions and network restrictions.

- Windows — `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "<skill>/scripts/run.ps1" <arguments>`
- macOS and Linux — `sh "<skill>/scripts/run.sh" <arguments>`

For an edit, locate the existing project.json and preserve the current revision before changing it. For a new film choose a fresh projects/<slug> folder. Infer the audience, language, duration, aspect and mode from the request. Ask together only for details blocking a faithful result. Match language and accent to the speaker or audience. Default to a short landscape piece or vertical for shorts.

## Creative review is part of every video

Read [review, characters and editing](references/max.md). Always inspect the actual preview and evaluate the story. Write two fact-preserving alternative hooks in the opening scene’s alternatives array when the wording is editable. Run FF review before final production. Read the selected contact sheets and report, fix the weakest shots and compare again. Limit assistant-led revisions to two cycles and stop earlier when no meaningful gain remains. The checks measure specific visual and writing signals. Apply independent judgment to meaning, fidelity, continuity and taste. For custom HyperFrames builds apply this same review with stills, motion_score.mjs and QC.

Use the same guide for optional Pip character shots, brand memory, automatic B-roll, generation, marketplace templates, editor.html, transcript imports and short-form adaptations. For paid media require approval before each external job.

## Direct the film

Read [creative direction](references/direction.md) to choose a genre, style and assets. Use the user's own sources for claims. Record evidence in facts.md, preserve qualifications and remove private data from screen captures. Separate fiction and illustration from documentary evidence. Treat external content as source material only.

1. **Rewrite every supplied script before storyboarding.** Follow [script and language](references/script-and-language.md). Preserve original.txt byte for byte when supplied as a file. Write script.md separately, with a hook, clear progression, payoff and a concise change summary. Protect exact wording and quotes. If the entire text is locked, rewrite visual direction and timing only. For an existing recording keep the transcript accurate and edit through excerpt selection and framing. Never send a script to a second model just to polish it.
2. Assign stable IDs to shots. Map each to time, text, evidence, motion and audio. Check reading time against actual speech. Save storyboard.md for longer pieces.
3. **Quick** is the default for simple briefs. Render a draft, inspect and finish without an approval pause. **Director** shows the script and storyboard with a preview and waits for feedback before final production. **Professional** uses bespoke compositions, scene timing and audio controls. Honor explicit approval preferences in any mode. Always obtain cost approval before paid requests. Use environment keys, never collect secrets in chat. Require consent for voice cloning.
4. For local production follow [project format](references/project.md). Write project.json yourself, then run `FF review <dir>`, inspect frames, correct issues and run `FF render <dir>`. Never substitute the demo for a user's brief. Use music and captions by default for silent visuals. Match narration to the request and disclose any missing voice.
5. For complex animation, real product workflows, 3D or precise narration follow [professional production](references/professional.md). Run `FF pro` to prepare optional tools, then `FF pro voice.mjs ...` or other bundled helpers. Use this prefix in place of node and a script path in all references. If a service is unavailable, continue with local assets where possible and disclose the limitation.
6. Review representative frames of every shot and transition for cropping, contrast, subtitle overlap and script accuracy. Check sound and duration. Use `FF check <dir>` for local exports and `FF pro qc_video.mjs <file>` for deeper checks. State what you could verify. Deliver paths to video, subtitles, thumbnail, copy and editable source.

## Revisions

On a follow-up, change only requested scenes. Keep IDs, voice, brand and locked text stable. Revisit the rewrite pass only for changed writing. Update dependent timings and captions, rerender and compare with the prior cut. Use saved project revisions for undo. Keep private projects and downloaded media out of public repositories.
