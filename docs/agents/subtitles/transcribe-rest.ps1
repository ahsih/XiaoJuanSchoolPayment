$repo = 'C:\Work\XiaoJuanSchoolPayment'
$root = "$repo\xiaojuanschoolpayment.client\public\assets"
$s = 'C:\Users\ahsih\AppData\Local\Temp\claude\390576ced7c8b155\59889562-0878-458a-8766-2601d752a296\scratchpad'
$out = "$s\srt-rest"
$model = 'C\\:/Users/ahsih/whisper-models/ggml-large-v3-turbo-q5_0.bin'
New-Item -ItemType Directory -Force $out | Out-Null
$done = @(git -C $repo diff --cached --name-only -- '*.mp4' | ForEach-Object { ($_ -replace '^xiaojuanschoolpayment.client/public/assets/', '') -replace '/', '\' })
$skip = 'cg-banilad\videos\student-day.mp4', 'cg-banilad\videos\student-day-2.mp4', 'cg-sparta\videos\student-day.mp4', 'cpi\videos\new-students.mp4', 'icl\videos\icl-job-interview.mp4', 'ciec\videos\ciec-student-teachers.mp4', 'fella-2\videos\ssc-interview.mp4'
$map = @()
Push-Location $out
foreach ($f in Get-ChildItem -Recurse -File $root -Include *.mp4, *.mov, *.webm) {
  $rel = $f.FullName.Substring($root.Length + 1)
  if ($rel -like 'cia*' -or $done -contains $rel -or $skip -contains $rel) { continue }
  $key = ($rel -replace '\.(mp4|mov|webm)$', '') -replace '\\videos\\', '__' -replace '\\', '__' -replace '[^A-Za-z0-9_.-]', '-'
  $map += "$key|$rel"
  if (Test-Path "$key.srt") { continue }
  & ffmpeg -hide_banner -loglevel error -y -i $f.FullName -vn -af "whisper=model=${model}:language=auto:queue=10:destination=$key.srt:format=srt" -f null - 2>&1 | Select-Object -Last 1
}
$map | Set-Content -Encoding utf8 "$s\rest-map.txt"
"videos: $($map.Count)"
Pop-Location
