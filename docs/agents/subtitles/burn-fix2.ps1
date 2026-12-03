param([hashtable]$Fix)  # asset rel path (forward slashes) -> "margin" or "margin/fontsize"
# Re-burns from the last version of each video that is not one of our subtitle commits.
$repo = 'C:\Work\XiaoJuanSchoolPayment'
$assets = "$repo\xiaojuanschoolpayment.client\public\assets"
$s = 'C:\Users\ahsih\AppData\Local\Temp\claude\390576ced7c8b155\59889562-0878-458a-8766-2601d752a296\scratchpad'
$tmp = "$s\fix2"; New-Item -ItemType Directory -Force $tmp | Out-Null
foreach ($srt in Get-ChildItem -Recurse "$repo\docs\agents\subtitles\*.srt") {
  $rel = $srt.FullName.Substring("$repo\docs\agents\subtitles\".Length) -replace '\.srt$', ''
  $dir = Split-Path $rel; $name = Split-Path $rel -Leaf; $video = $null
  foreach ($c in "$dir\videos\$name", "$dir\$name", "philippines\$dir\videos\$name") { foreach ($e in '.mp4', '.webm', '.mov') { if (-not $video -and (Test-Path "$assets\$c$e")) { $video = "$c$e" } } }
  if (-not $video) { continue }
  $key = $video -replace '\\', '/'
  if (-not $Fix.ContainsKey($key)) { continue }
  $gp = "xiaojuanschoolpayment.client/public/assets/$key"
  $commit = (git -C $repo log --format='%H|%s' -- $gp | Where-Object { $_ -notmatch 'Chinese subtitles' } | Select-Object -First 1) -split '\|' | Select-Object -First 1
  if (-not $commit) { "NO ORIGINAL $key"; continue }
  $orig = "$tmp\orig.mp4"
  cmd /c "git -C `"$repo`" show `"${commit}:$gp`" > `"$orig`""
  $r = (& ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 $orig) -split ','
  $size = if ([int]$r[1] -gt [int]$r[0]) { 11 } else { 17 }
  $m, $f = "$($Fix[$key])" -split '/'; if ($f) { $size = $f }
  Copy-Item $srt.FullName "$tmp\cur.srt" -Force
  $style = "FontName=Microsoft YaHei,FontSize=$size,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=1.6,Shadow=0.6,MarginV=$m"
  Push-Location $tmp
  & ffmpeg -hide_banner -loglevel error -y -i $orig -vf "subtitles=cur.srt:force_style='$style'" -c:v libx264 -preset medium -crf 24 -c:a copy -movflags +faststart "$tmp\new.mp4"
  Pop-Location
  Copy-Item "$tmp\new.mp4" "$assets\$video" -Force
  "fixed $key ($($Fix[$key])) from $($commit.Substring(0,8))"
}
