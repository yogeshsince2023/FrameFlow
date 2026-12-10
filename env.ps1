# Puts the local tools first on PATH for this shell. Dot-source it:  . .\env.ps1
$tools = Join-Path $PSScriptRoot 'tools'
$env:PATH = "$tools\ffmpeg\bin;$tools\venv\Scripts;$tools\hyperframes\node_modules\.bin;$env:PATH"
$env:XDG_CACHE_HOME = "$tools\cache"  # Whisper models live in tools\cache\whisper

# yt-dlp has no env var for its config file, so wrap it
function yt-dlp { & "$tools\venv\Scripts\yt-dlp.exe" --config-locations "$tools\yt-dlp.conf" @args }
