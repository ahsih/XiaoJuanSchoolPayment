param([string[]]$Only, [string]$Tag = 'x')
# Three frames per subtitled video (while a Chinese cue shows), lower part only, one row per video.
$repo = 'C:\Work\XiaoJuanSchoolPayment'
$assets = "$repo\xiaojuanschoolpayment.client\public\assets"
$s = 'C:\Users\ahsih\AppData\Local\Temp\claude\390576ced7c8b155\59889562-0878-458a-8766-2601d752a296\scratchpad'
$tmp = "$s\c3-$Tag"; Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue; New-Item -ItemType Directory "$tmp\L", "$tmp\P" | Out-Null
function Sec([string]$t) { $p = $t -split '[:,]'; [int]$p[0] * 3600 + [int]$p[1] * 60 + [int]$p[2] + [int]$p[3] / 1000 }
$list = @(); $n = @{ L = 0; P = 0 }
foreach ($srt in Get-ChildItem -Recurse "$repo\docs\agents\subtitles\*.srt") {
  $rel = $srt.FullName.Substring("$repo\docs\agents\subtitles\".Length) -replace '\.srt$', ''
  $dir = Split-Path $rel; $name = Split-Path $rel -Leaf
  $video = $null
  foreach ($c in "$dir\videos\$name", "$dir\$name", "philippines\$dir\videos\$name") { foreach ($e in '.mp4', '.webm', '.mov') { if (-not $video -and (Test-Path "$assets\$c$e")) { $video = "$assets\$c$e" } } }
  if (-not $video) { "NO VIDEO $rel"; continue }
  $id = $rel -replace '\\', '/'
  if ($Only -and $Only -notcontains $id) { continue }
  $times = @(Get-Content -Encoding utf8 $srt.FullName | Where-Object { $_ -match '^(\S+) --> (\S+)$' } | ForEach-Object { $null = $_ -match '^(\S+) --> (\S+)$'; ((Sec $Matches[1]) + (Sec $Matches[2])) / 2 })
  $pick = @($times[[int]($times.Count * 0.2)], $times[[int]($times.Count * 0.5)], $times[[math]::Min($times.Count - 1, [int]($times.Count * 0.8))])
  $r = (& ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 $video) -split ','
  $o = if ([int]$r[1] -gt [int]$r[0]) { 'P' } else { 'L' }
  $k = $n[$o]; $n[$o]++
  $vf = if ($o -eq 'P') { 'scale=720:1280,crop=720:768:0:512,scale=120:-1' } else { 'scale=1280:720,crop=1280:288:0:432,scale=360:-1' }
  $j = 0
  foreach ($t in $pick) { & ffmpeg -hide_banner -loglevel error -y -ss $t -i $video -frames:v 1 -vf $vf ("$tmp\$o\{0:D3}-$j.png" -f $k) ; $j++ }
  & ffmpeg -hide_banner -loglevel error -y -i ("$tmp\$o\{0:D3}-0.png" -f $k) -i ("$tmp\$o\{0:D3}-1.png" -f $k) -i ("$tmp\$o\{0:D3}-2.png" -f $k) -filter_complex "hstack=3,drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='$k':x=2:y=2:fontsize=16:fontcolor=yellow:box=1:boxcolor=black" ("$tmp\$o\row{0:D3}.png" -f $k)
  "$o$k $id"
}
# landscape: 20 rows per sheet; portrait: 4 videos per row, 12 rows per sheet
$rows = Get-ChildItem "$tmp\L\row*.png" | Sort-Object Name
for ($p = 0; $p * 20 -lt $rows.Count; $p++) { $chunk = $rows[($p * 20)..([math]::Min($rows.Count, ($p + 1) * 20) - 1)]; $in = $chunk | ForEach-Object { '-i'; $_.FullName }; & ffmpeg -hide_banner -loglevel error -y @in -filter_complex "vstack=$($chunk.Count)" "$s\c3-$Tag-L$p.png" }
$rows = Get-ChildItem "$tmp\P\row*.png" | Sort-Object Name
for ($p = 0; $p * 48 -lt $rows.Count; $p++) {
  $chunk = @($rows[($p * 48)..([math]::Min($rows.Count, ($p + 1) * 48) - 1)])
  while ($chunk.Count % 4) { $chunk += $chunk[-1] }
  $in = $chunk | ForEach-Object { '-i'; $_.FullName }; $q = $chunk.Count / 4
  $fc = (0..($q - 1) | ForEach-Object { $b = $_ * 4; "[$b][$($b+1)][$($b+2)][$($b+3)]hstack=4[r$_]" }) -join ';'
  $fc += ';' + ((0..($q - 1) | ForEach-Object { "[r$_]" }) -join '') + "vstack=$q"
  if ($q -eq 1) { $fc = '[0][1][2][3]hstack=4' }
  & ffmpeg -hide_banner -loglevel error -y @in -filter_complex $fc "$s\c3-$Tag-P$p.png"
}
