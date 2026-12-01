param([string[]]$Only, [hashtable]$Margin = @{})
# Burns zh-rest subtitles into the ORIGINAL videos (git HEAD copies in the working tree) -> out-new.
$repo = 'C:\Work\XiaoJuanSchoolPayment'
$root = "$repo\xiaojuanschoolpayment.client\public\assets"
$s = 'C:\Users\ahsih\AppData\Local\Temp\claude\390576ced7c8b155\59889562-0878-458a-8766-2601d752a296\scratchpad'
& "$s\tosrt.ps1" -TxtDir "$s\zh-new" -SrtDir "$s\zh-new-srt"
$map = @{}; foreach ($l in Get-Content -Encoding utf8 "$s\new-map.txt") { $k, $p = $l -split '\|', 2; $map[$k] = $p }
$out = "$s\out-new"; New-Item -ItemType Directory -Force $out | Out-Null
Push-Location "$s\zh-new-srt"
foreach ($srt in Get-ChildItem *.srt) {
  $key = $srt.BaseName
  if ($Only -and $Only -notcontains $key) { continue }
  if (-not $map[$key]) { "NO MAP: $key"; continue }
  $src = Join-Path $root $map[$key]
  $ext = [IO.Path]::GetExtension($src)
  $r = (& ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 $src) -split ','
  $portrait = [int]$r[1] -gt [int]$r[0]
  $school = ($key -split '__')[0]; if ($school -eq 'philippines' -or $school -eq 'campustop') { $school = ($key -split '__')[1] }
  if ($portrait) { $size = 11; $mv = 75 }
  else { $size = 17; $mv = if ($key -eq 'smeag-capital__student-interview') { 110 } elseif ($key -like '*jic*' -or $key -like 'cpils*') { 60 } else { 31 } }
  $align = ''; if ($Margin.ContainsKey($key)) { $mv = "$($Margin[$key])"; if ($mv -like 'T*') { $align = ',Alignment=8'; $mv = $mv.Substring(1) } }
  $style = "FontName=Microsoft YaHei,FontSize=$size,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=1.6,Shadow=0.6,MarginV=$mv$align"
  $acodec = if ($ext -eq '.webm') { @('-c:a', 'libopus') } else { @('-c:a', 'copy') }
  $vcodec = if ($ext -eq '.webm') { @('-c:v', 'libvpx-vp9', '-crf', '33', '-b:v', '0') } else { @('-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-movflags', '+faststart') }
  & ffmpeg -hide_banner -loglevel error -y -i $src -vf "subtitles=$($srt.Name):force_style='$style'" @vcodec @acodec "$out\$key$ext"
  '{0}: {1:N1} -> {2:N1} MB' -f $key, ((Get-Item $src).Length / 1MB), ((Get-Item "$out\$key$ext").Length / 1MB)
}
Pop-Location


