# Source video (URL or local file) -> HyperFrames title card + captioned video, all 1920x1080.
#   yt-dlp downloads into "raw footage", Whisper writes captions, HyperFrames renders the intro,
#   FFmpeg joins intro + video and burns the captions in. Output goes to export\<title>\final.mp4
# Usage:  powershell -ExecutionPolicy Bypass -File .\make-video.ps1 "https://youtu.be/..."
#         powershell -ExecutionPolicy Bypass -File .\make-video.ps1 ".\raw footage\clip.mp4" -Model medium -Device cpu
param(
    [Parameter(Mandatory)][string]$Source,
    [string]$Model = 'small',        # tiny/base/small fit the 4 GB GPU; medium/large need -Device cpu
    [string]$Device = 'cuda',
    [string]$Language = 'en',
    [string]$Encoder = 'auto'        # auto = h264_nvenc if it works here, else libx264
)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
. "$root\env.ps1"
function Check($what) { if ($LASTEXITCODE -ne 0) { throw "$what failed (exit $LASTEXITCODE)" } }

# FFmpeg 9 NVENC needs NVIDIA driver 610+, so probe instead of assuming
if ($Encoder -eq 'auto') {
    ffmpeg -hide_banner -loglevel quiet -f lavfi -i color=s=256x256:d=0.1 -c:v h264_nvenc -f null -
    $Encoder = if ($LASTEXITCODE -eq 0) { 'h264_nvenc' } else { 'libx264' }
}
Write-Host "   encoder: $Encoder"

# 1. Get the video
if ($Source -match '^https?://') {
    Write-Host '== Downloading (yt-dlp)'
    $out = yt-dlp --no-simulate --no-playlist -f 'bv*[height<=1080]+ba/b' --merge-output-format mp4 `
        -P "$root\raw footage" -o '%(id)s.%(ext)s' -O '%(title)s' -O 'after_move:filepath' $Source
    Check 'yt-dlp'
    $title, $video = @($out)[-2..-1]
} else {
    $video = (Resolve-Path $Source).Path
    $title = [IO.Path]::GetFileNameWithoutExtension($video)
}
$safe = ($title -replace '[\\/:*?"<>|]', '_').Trim()
$work = "$root\export\$safe"
New-Item -ItemType Directory -Force $work | Out-Null
Write-Host "   title: $title`n   video: $video`n   work:  $work"

# 2. Captions (self-healing: fall back to CPU if CUDA fails or runs out of VRAM)
Write-Host "== Transcribing (whisper $Model on $Device)"
whisper $video --model $Model --device $Device --language $Language --output_format srt --output_dir $work | Out-Null
if ($LASTEXITCODE -ne 0 -and $Device -eq 'cuda') {
    Write-Warning "Whisper on CUDA failed (exit $LASTEXITCODE); retrying on CPU..."
    $Device = 'cpu'
    whisper $video --model $Model --device cpu --language $Language --output_format srt --output_dir $work | Out-Null
}
Check 'whisper'
# fixed name keeps the ffmpeg subtitles filter free of path escaping
Move-Item -Force "$work\$([IO.Path]::GetFileNameWithoutExtension($video)).srt" "$work\captions.srt"

# 3. Title card
Write-Host '== Rendering intro (HyperFrames)'
Remove-Item -Recurse -Force "$work\intro" -ErrorAction SilentlyContinue
Copy-Item -Recurse "$root\templates\intro" "$work\intro"
$html = "$work\intro\index.html"
$text = (Get-Content -Raw -Encoding UTF8 $html).Replace('{{TITLE}}', [Net.WebUtility]::HtmlEncode($title))
[IO.File]::WriteAllText($html, $text)
Push-Location "$work\intro"
try { hyperframes render --output "$work\intro.mp4" | Out-Null; Check 'hyperframes render' } finally { Pop-Location }

# 4. Join + burn captions
# shortcut: assumes the source has an audio track (Whisper needs one anyway)
Write-Host '== Joining and burning captions (FFmpeg)'
$fit = 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,format=yuv420p'
$graph = "[0:v]$fit[v0];[2:v]$fit,subtitles=captions.srt:force_style='FontName=Arial,FontSize=18,Outline=2,MarginV=24'[v1];" +
    "[2:a]aresample=48000,aformat=channel_layouts=stereo[a1];[v0][1:a][v1][a1]concat=n=2:v=1:a=1[v][a]"
Push-Location $work
try {
    ffmpeg -hide_banner -loglevel error -y -i intro.mp4 -f lavfi -t 3 -i anullsrc=r=48000:cl=stereo -i $video `
        -filter_complex $graph -map '[v]' -map '[a]' -c:v $Encoder -b:v 8M -c:a aac -b:a 192k -movflags +faststart final.mp4
    Check 'ffmpeg'
} finally { Pop-Location }

Write-Host "`nDone: $work\final.mp4"
