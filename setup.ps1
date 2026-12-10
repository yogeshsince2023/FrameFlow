# One-time setup (Windows). Needs only Node.js >= 22 (https://nodejs.org). Everything else is downloaded into .\tools:
# ffmpeg, a Python venv (edge-tts, pypdf, pillow, yt-dlp), HyperFrames and its Chrome.
# Run:  powershell -ExecutionPolicy Bypass -File .\setup.ps1            (add -WithWhisper for openai-whisper, 1-3 GB)
param([switch]$WithWhisper)
$ErrorActionPreference = 'Stop'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Install Node.js >= 22 first: https://nodejs.org/' }
$env:PV_ROOT = $PSScriptRoot
$a = @("$PSScriptRoot\.claude\skills\frameflow\scripts\preflight.mjs", '--fix')
if ($WithWhisper) { $a += '--with-whisper' }
node @a
Write-Host "`nDone. Load the tools in a shell with:  . .\env.ps1"
