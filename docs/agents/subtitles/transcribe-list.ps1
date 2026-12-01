param([string]$ListFile, [string]$OutDir, [string]$MapFile)
$root = 'C:\Work\XiaoJuanSchoolPayment\xiaojuanschoolpayment.client\public\assets'
$model = 'C\\:/Users/ahsih/whisper-models/ggml-large-v3-turbo-q5_0.bin'
New-Item -ItemType Directory -Force $OutDir | Out-Null
$map = @()
Push-Location $OutDir
foreach ($rel in Get-Content $ListFile) {
  $rel = $rel.Trim(); if (-not $rel) { continue }
  $key = (($rel -replace '\.(mp4|mov|webm)$', '') -replace '/videos/', '__' -replace '/', '__') -replace '[^A-Za-z0-9_.-]', '-'
  $map += "$key|$($rel -replace '/', '\')"
  if (Test-Path "$key.srt") { continue }
  & ffmpeg -hide_banner -loglevel error -y -i (Join-Path $root $rel) -vn -af "whisper=model=${model}:language=auto:queue=10:destination=$key.srt:format=srt" -f null - 2>&1 | Select-Object -Last 1
}
Pop-Location
$map | Set-Content -Encoding utf8 $MapFile
"mapped $($map.Count); srt $((Get-ChildItem "$OutDir\*.srt").Count)"
