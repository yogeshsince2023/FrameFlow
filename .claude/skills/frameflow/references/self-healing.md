# Self-healing & automatic error recovery

When any setup step, tool invocation, check, or render fails, **diagnose and repair automatically** before asking the user for help. Only stop for missing user secrets (`SARVAM_API_KEY`, `ELEVENLABS_API_KEY`, `PEXELS_API_KEY`) or missing prerequisite runtimes (`node`, `uv`) that require system-level installation.

## 1. Setup & environment repair

Run the self-healing doctor first whenever any tool (`ffmpeg`, `ffprobe`, `hyperframes`, `whisper`, `edge-tts`, `yt-dlp`, `yt-dlp.conf`) is missing or misconfigured:

```powershell
node .claude/skills/frameflow/scripts/preflight.mjs --fix
```

What `--fix` repairs automatically:
- Missing `tools/ffmpeg/bin/{ffmpeg,ffprobe}.exe` on Windows -> downloads and extracts portable `ffmpeg-release-essentials`.
- Missing `tools/venv` -> creates Python 3.12 venv via `uv`.
- Missing `openai-whisper`, `yt-dlp[default]`, or `edge-tts` -> installs via `uv pip install` (auto-falls back from `--torch-backend cu126` to CPU if CUDA fails or no NVIDIA GPU is present).
- Missing `tools/yt-dlp.conf` -> writes `--js-runtimes node`.
- Missing `tools/hyperframes` -> installs `hyperframes@0.9.0`.
- Sets `profile.encoder` (`h264_nvenc` only if probed cleanly, else `libx264`) and `profile.whisperDevice` (`cuda` if `>= 3 GB` VRAM, else `cpu`).

If a command runs in a fresh shell where `tools/` isn't on `PATH`, dot-source `. .\env.ps1` (PowerShell) or prepend `tools/ffmpeg/bin`, `tools/venv/Scripts`, and `tools/hyperframes/node_modules/.bin` before retrying.

## 2. Runtime recovery playbooks

| Failure | Automatic fix |
|---|---|
| **`h264_nvenc` fails / driver mismatch** | Re-run FFmpeg with `-c:v libx264 -preset medium -crf 18` (already probed by `preflight.mjs` and `make-video.ps1`). |
| **Whisper CUDA OOM or `cublas`/`cudnn` error** | Retry with `--device cpu` (and if still slow/OOM, step down `--model small` -> `base`). |
| **`edge-tts` transient network / 403 error** | Retry once after 2 s; if still failing, check internet or fall back to another `en-IN` / `hi-IN` neural voice from `voice.mjs list-edge`. |
| **`hyperframes render` OOM / timeout / blank frames** | Step down `--workers` (`8 -> 4 -> 2 -> 1`). If it still fails, step down canvas along `.profile.json`'s `fallbackLadder` (`1080p -> 720p`) and note the delivered tier in `REPORT.md`. |
| **`hyperframes check --json` reports errors** | Parse `layout.findings` and fix deterministically before rendering:<br>• `text_occluded`: give the text element `position:relative; z-index:2` (or higher than the overlay/shine) or mark intentional layering.<br>• `outside_safe_zone` (9:16): move key text/UI inside `x: 310..1610, y: 60..930` (on the 1920x1080 `.stage`) or `15%..65%` vertical band.<br>• `clipped_text`: widen container or allow wrapping.<br>• Contrast warnings: darken grey UI labels to `>= 4.5:1`.<br>Re-run `hyperframes check --json` until `errorCount === 0`. |
| **`qc_video.mjs` reports `WARN` on `true peak > -1 dBTP`** | Re-normalize audio only (`-c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11`) and re-run `qc_video.mjs`. |
| **`render/<ratio>` locked on Windows** | Never delete the folder directly; `build_video.mjs` already refreshes `assets/` and `index.html` inside it. Close any running `hyperframes preview` server first if a file lock persists. |
| **PowerShell 5.1 issues (`&&`, slow `Invoke-WebRequest`)** | Use `;` and check `$LASTEXITCODE`, and set `$ProgressPreference = 'SilentlyContinue'` before downloads. |
