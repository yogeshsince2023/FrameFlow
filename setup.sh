#!/usr/bin/env bash
# One-time setup (macOS / Linux; not yet tested on those systems). Needs Node.js >= 22 and Python 3.10+ (or uv).
# Downloads ffmpeg (brew on macOS, static build on Linux), a Python venv (edge-tts, pypdf, pillow, yt-dlp), HyperFrames and its Chrome into ./tools.
# Run: bash setup.sh [--with-whisper]
set -e
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Install Node.js >= 22 first: https://nodejs.org/"; exit 1; }
PV_ROOT="$PWD" node .claude/skills/frameflow/scripts/preflight.mjs --fix "$@"
echo; echo 'Done. Load the tools in a shell with:  source ./env.sh'
