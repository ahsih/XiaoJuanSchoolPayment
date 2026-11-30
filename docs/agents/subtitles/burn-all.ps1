param([string[]]$Only)
$root = 'C:\Work\XiaoJuanSchoolPayment\xiaojuanschoolpayment.client\public\assets'
$s = 'C:\Users\ahsih\AppData\Local\Temp\claude\390576ced7c8b155\59889562-0878-458a-8766-2601d752a296\scratchpad'
& "$s\tosrt.ps1" -TxtDir "$s\zh-all" -SrtDir "$s\zh-srt"
$out = "$s\out-all"; New-Item -ItemType Directory -Force $out | Out-Null
$low = 'burlington__student-story', 'iu__iu-student-story-2', 'monol-main__student-day-brazil', 'iu__iu-student-day', 'iu__iu-student-story-1'
Push-Location "$s\zh-srt"
foreach ($srt in Get-ChildItem *.srt) {
  $key = $srt.BaseName
  if ($Only -and $Only -notcontains $key) { continue }
  $school, $name = $key -split '__'
  $dir = if ($school -like 'monol-*') { "philippines\$school" } else { $school }
  $src = Join-Path $root "$dir\videos\$name.mp4"
  $r = (& ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 $src) -split ','
  if ([int]$r[1] -gt [int]$r[0]) { $size = 11; $mv = if ($low -contains $key) { 35 } else { 75 } }
  else { $size = 17; $mv = if ($school -like 'fella-*' -or $school -eq 'philinter' -or $school -eq 'cip' -or $school -eq 'beci-eop') { 45 } else { 31 } }
  $style = "FontName=Microsoft YaHei,FontSize=$size,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=1.6,Shadow=0.6,MarginV=$mv"
  & ffmpeg -hide_banner -loglevel error -y -i $src -vf "subtitles=$($srt.Name):force_style='$style'" -c:v libx264 -preset medium -crf 24 -c:a copy -movflags +faststart "$out\$key.mp4"
  '{0}: {1:N1} -> {2:N1} MB' -f $key, ((Get-Item $src).Length / 1MB), ((Get-Item "$out\$key.mp4").Length / 1MB)
}
Pop-Location


