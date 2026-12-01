param([string]$VideoDir, [string[]]$Names, [string]$OutDir)
$model = 'C\\:/Users/ahsih/whisper-models/ggml-large-v3-turbo-q5_0.bin'
New-Item -ItemType Directory -Force $OutDir | Out-Null
Push-Location $OutDir
foreach ($n in $Names) {
  $src = Join-Path $VideoDir "$n.mp4"
  $sw = [Diagnostics.Stopwatch]::StartNew()
  & ffmpeg -hide_banner -loglevel error -y -i $src -vn -af "whisper=model=${model}:language=auto:queue=10:destination=$n.srt:format=srt" -f null - 2>&1 | Select-Object -Last 3
  "$n done in {0:N0}s" -f $sw.Elapsed.TotalSeconds
}
Pop-Location

