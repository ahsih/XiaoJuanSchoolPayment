$root = 'C:\Work\XiaoJuanSchoolPayment\xiaojuanschoolpayment.client\public\assets'
$out = 'C:\Users\ahsih\AppData\Local\Temp\claude\390576ced7c8b155\59889562-0878-458a-8766-2601d752a296\scratchpad\srt-all'
$model = 'C\\:/Users/ahsih/whisper-models/ggml-large-v3-turbo-q5_0.bin'
New-Item -ItemType Directory -Force $out | Out-Null
Push-Location $out
$files = Get-ChildItem -Recurse -File $root -Include *.mp4 | Where-Object { $_.FullName -match 'interview|review|student|feedback' -and $_.FullName -notmatch '\\cia|\\bcebu\\' }
foreach ($f in $files) {
  $key = $f.FullName.Substring($root.Length + 1).Replace('philippines\', '').Replace('\videos\', '__').Replace('.mp4', '')
  if (Test-Path "$key.srt") { continue }
  & ffmpeg -hide_banner -loglevel error -y -i $f.FullName -vn -af "whisper=model=${model}:language=auto:queue=10:destination=$key.srt:format=srt" -f null - 2>&1 | Select-Object -Last 2
}
"done: $((Get-ChildItem *.srt).Count) files"
Pop-Location
