$ErrorActionPreference = 'Stop'
$cache = if ($env:FRAMEFLOW_HOME) { $env:FRAMEFLOW_HOME } else { Join-Path $HOME '.frameflow' }
$node = Get-Command node.exe -ErrorAction SilentlyContinue
if (!$node -or [int](& node.exe -p "process.versions.node.split('.')[0]") -lt 22 -or !(Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    $name = 'node-v24.24.0-win-x64'
    $folder = Join-Path $cache $name
    if (!(Test-Path (Join-Path $folder 'node.exe'))) {
        New-Item -ItemType Directory -Force -Path $cache | Out-Null
        $zip = Join-Path $cache "$name.zip"
        $ProgressPreference = 'SilentlyContinue'
        Invoke-WebRequest "https://nodejs.org/dist/v24.24.0/$name.zip" -OutFile $zip -UseBasicParsing
        if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc') { throw 'Invalid Node checksum' }
        Expand-Archive -LiteralPath $zip -DestinationPath $cache -Force
        Remove-Item -LiteralPath $zip
    }
    $env:PATH = "$folder;$env:PATH"
}
& node.exe (Join-Path $PSScriptRoot 'frameflow.mjs') @args
exit $LASTEXITCODE
