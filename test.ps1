# End-to-end test: runs make-video.ps1 on a short public clip and checks every stage's output.
# Usage:  powershell -ExecutionPolicy Bypass -File .\test.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
. "$root\env.ps1"
$fails = 0
function Assert($ok, $msg) {
    if ($ok) { Write-Host "PASS  $msg" -ForegroundColor Green } else { Write-Host "FAIL  $msg" -ForegroundColor Red; $script:fails++ }
}

# "Me at the zoo": 19 s, first YouTube video, has clear speech about elephants
& "$root\make-video.ps1" 'https://www.youtube.com/watch?v=jNQXAC9IVRw'
$work = "$root\export\Me at the zoo"
Write-Host "`n== Checks"

Assert (Test-Path "$root\raw footage\jNQXAC9IVRw.mp4") 'yt-dlp downloaded the source'
$srt = Get-Content -Raw "$work\captions.srt" -ErrorAction SilentlyContinue
Assert ($srt -match 'elephant') 'Whisper captions mention "elephant"'

$intro = ffprobe -v error -show_entries format=duration -of csv=p=0 "$work\intro.mp4"
Assert ([math]::Abs([double]$intro - 3) -lt 0.2) "HyperFrames intro is 3 s (got $intro)"

$v = ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height -of csv=p=0 "$work\final.mp4"
$a = ffprobe -v error -select_streams a:0 -show_entries stream=codec_name -of csv=p=0 "$work\final.mp4"
$d = ffprobe -v error -show_entries format=duration -of csv=p=0 "$work\final.mp4"
Assert ($v -eq 'h264,1920,1080') "final.mp4 video is h264 1920x1080 (got $v)"
Assert ($a -eq 'aac') "final.mp4 has AAC audio (got $a)"
Assert ([math]::Abs([double]$d - 22) -lt 0.6) "final.mp4 is intro + clip, about 22 s (got $d)"

# frames to eyeball: title card, and a captioned moment of the clip
ffmpeg -hide_banner -loglevel error -y -ss 1.5 -i "$work\final.mp4" -frames:v 1 "$work\check-intro.png"
ffmpeg -hide_banner -loglevel error -y -ss 8 -i "$work\final.mp4" -frames:v 1 "$work\check-captions.png"
Assert ((Test-Path "$work\check-intro.png") -and (Test-Path "$work\check-captions.png")) 'check frames written'

if ($fails) { Write-Host "`n$fails check(s) failed" -ForegroundColor Red; exit 1 }
Write-Host "`nAll checks passed. Output: $work\final.mp4" -ForegroundColor Green
