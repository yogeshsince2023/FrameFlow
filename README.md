# FrameFlow

Turn a rough script, website, recording or idea into an editable MP4 with your AI coding assistant.

[Watch the 30-second demo](examples/showcase.mp4) · [Open its scene file](examples/showcase.json) · [See the skill](.claude/skills/frameflow/SKILL.md)

![Ten scenes from the FrameFlow demo](examples/gallery.jpg)

## Install once

Ask a file-capable assistant with terminal access to do this for you.

> Install the frameflow skill from yogeshsince2023/FrameFlow on branch codex/frameflow-portable, path .claude/skills/frameflow. Copy the complete folder to your skill directory and use it to make a short video. Run the bundled launcher yourself.

The whole skill lives in that one folder. No repository checkout, global Python environment, API key or manual PATH setup is required for a local video. If the assistant already has an older copy, update that copy to avoid loading stale instructions.

### Codex

```text
$skill-installer install frameflow from repo yogeshsince2023/FrameFlow with --ref codex/frameflow-portable --path .claude/skills/frameflow
```

### Claude Code, Cursor, Antigravity, Codex and VS Code with GitHub Copilot

Run this in your project with Node and npm available. It installs the skill for the listed agents. You can remove targets you do not use. Add `-g` for a user-wide installation.

```sh
npx skills add "https://github.com/yogeshsince2023/FrameFlow.git#codex/frameflow-portable" --skill frameflow -a claude-code codex antigravity cursor github-copilot --copy
```

Once merged into the default branch, use `npx skills add yogeshsince2023/FrameFlow --skill frameflow`. Without the Skills CLI, the assistant can copy the skill folder directly to its supported skill location. For tools without skill discovery, point the agent at SKILL.md. Reload skills or start a fresh conversation if needed. Chat-only clients cannot render local files.

## Ask for a video

> Make a 20-second vertical video about my bakery using these photos. Rewrite my script in conversational Hindi, keep the opening quote exact and use warm colors.

> Show me a storyboard and a preview of a 45-second product walkthrough from this website. Use the real screens.

> Keep the voice and timing. Replace scene two with my new photo and export in 4:5.

**Quick** produces a local cut. **Director** pauses for feedback. **Professional** uses custom HTML motion graphics and HyperFrames. The host assistant rewrites supplied scripts, preserves original wording in a separate file and respects locked lines. The command-line renderer consumes the edited scene plan directly.

Start with [the editable project format](.claude/skills/frameflow/references/project.md) or [creative directions for ten genres](.claude/skills/frameflow/references/direction.md). The [professional reference](.claude/skills/frameflow/references/professional.md) covers custom builds, narration and QC.

## What runs locally

| Capability | Requirements |
|---|---|
| Motion graphics, animated charts, images, footage, music, subtitles, thumbnails, scene revisions | Included renderer. No paid account. |
| Web capture, PDF extraction, HyperFrames, Edge voice | Optional production setup. Screen capture uses a browser. Edge voice sends text online. |
| Generated images or video | A connected generation tool in your assistant. Availability and charges depend on that tool. |
| Premium voice or stock video | Optional SARVAM_API_KEY, ELEVENLABS_API_KEY or PEXELS_API_KEY in the environment. Approve paid voice use first. |
| 3D device scenes and local transcription | Optional Blender installation or a separate Whisper download. |

First use needs internet access and permission to download and execute tools. The launcher uses Node 22+ with npm or downloads a checksum-verified Node distribution. It caches the locked renderer in ~/.frameflow. Override with FRAMEFLOW_HOME. The optional pro setup can download uv, Python, HyperFrames and related tools. Some browser and OS libraries may still be needed on minimal Linux systems. Bootstrap targets Windows x64, macOS Intel/Apple Silicon and Linux glibc x64/arm64 with standard shell, curl, tar and SHA utilities on Unix.

For a quick diagnostic, ask the assistant to run the launcher with `doctor`, then `setup` if the cache is missing. Check npm and nodejs.org connectivity if setup fails. For a low-memory machine start with preview. The sample is 7.5 seconds at 1080p and 30 fps. Render times vary with CPU and resolution.

## Developer smoke test

From the repository root, either of these creates a sample in a fresh directory.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .claude/skills/frameflow/scripts/run.ps1 create projects/demo
```

```sh
sh .claude/skills/frameflow/scripts/run.sh create projects/demo
```

Run `node tests/smoke.mjs` to test isolated installation, export, QC, previews, invalid input and scene reuse. The original setup and env helpers remain available for legacy repository workflows.

## Contribute a template

Submit a project JSON under examples/ with a short prompt, a preview and license notes for any media. Use relative paths, stable IDs and no secrets or executable downloads. Review media rights before sharing. The repository code is MIT licensed. See [LICENSE](LICENSE) and [font licenses](.claude/skills/frameflow/assets/fonts/OFL.txt).
