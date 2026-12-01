param([string[]]$Videos, [string]$Out)  # asset rel paths; 3 full frames each while a cue shows
$repo = 'C:\Work\XiaoJuanSchoolPayment'
$assets = "$repo\xiaojuanschoolpayment.client\public\assets"
$s = 'C:\Users\ahsih\AppData\Local\Temp\claude\390576ced7c8b155\59889562-0878-458a-8766-2601d752a296\scratchpad'
function Sec([string]$t) { $p = $t -split '[:,]'; [int]$p[0] * 3600 + [int]$p[1] * 60 + [int]$p[2] + [int]$p[3] / 1000 }
$tmp = "$s\fc"; Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue; New-Item -ItemType Directory $tmp | Out-Null
$rows = @(); $n = 0
foreach ($v in $Videos) {
  $srtRel = ($v -replace '/videos/', '/') -replace '\.(mp4|webm|mov)$', '.srt'
  $srt = "$repo\docs\agents\subtitles\$srtRel"
  if (-not (Test-Path $srt)) { $srt = "$repo\docs\agents\subtitles\$(($srtRel -replace '^philippines/', ''))" }
  $times = @(Get-Content -Encoding utf8 $srt | Where-Object { $_ -match '^(\S+) --> (\S+)$' } | ForEach-Object { $null = $_ -match '^(\S+) --> (\S+)$'; ((Sec $Matches[1]) + (Sec $Matches[2])) / 2 })
  $pick = @($times[[int]($times.Count * 0.15)], $times[[int]($times.Count * 0.5)], $times[[math]::Min($times.Count - 1, [int]($times.Count * 0.85))])
  $j = 0
  foreach ($t in $pick) { & ffmpeg -hide_banner -loglevel error -y -ss $t -i "$assets\$v" -frames:v 1 -vf 'scale=-2:300' ("$tmp\{0:D2}-$j.png" -f $n); $j++ }
  & ffmpeg -hide_banner -loglevel error -y -i ("$tmp\{0:D2}-0.png" -f $n) -i ("$tmp\{0:D2}-1.png" -f $n) -i ("$tmp\{0:D2}-2.png" -f $n) -filter_complex "hstack=3,drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='$n':x=2:y=2:fontsize=18:fontcolor=yellow:box=1:boxcolor=black,pad=1620:300:0:0" ("$tmp\row{0:D2}.png" -f $n)
  "$n $v"; $n++
}
$in = Get-ChildItem "$tmp\row*.png" | Sort-Object Name | ForEach-Object { '-i'; $_.FullName }
& ffmpeg -hide_banner -loglevel error -y @in -filter_complex "vstack=$n" $Out

