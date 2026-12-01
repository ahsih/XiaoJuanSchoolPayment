param([string[]]$Only)
$s = 'C:\Users\ahsih\AppData\Local\Temp\claude\390576ced7c8b155\59889562-0878-458a-8766-2601d752a296\scratchpad'
foreach ($o in 'L', 'P') { Remove-Item -Recurse -Force "$s\ck-$o" -ErrorAction SilentlyContinue; New-Item -ItemType Directory "$s\ck-$o" | Out-Null }
$i = @{ L = 0; P = 0 }
foreach ($v in Get-ChildItem "$s\out-rest\*") {
  if ($Only -and $Only -notcontains $v.BaseName) { continue }
  $cues = @(Get-Content -Encoding utf8 "$s\zh-rest\$($v.BaseName).txt" | Where-Object { $_ -match '^([\d.]+)-([\d.]+)\|' })
  $c = $cues[[math]::Min(1, $cues.Count - 1)] -split '[-|]'
  $t = ([double]$c[0] + [double]$c[1]) / 2
  $r = (& ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 $v.FullName) -split ','
  $o = if ([int]$r[1] -gt [int]$r[0]) { 'P' } else { 'L' }
  $n = $i[$o]; $i[$o]++
  $vf = if ($o -eq 'P') { 'scale=720:1280,crop=720:640:0:640,scale=160:-1' } else { 'scale=1280:720,crop=1280:260:0:460,scale=400:-1' }
  & ffmpeg -hide_banner -loglevel error -y -ss $t -i $v.FullName -frames:v 1 -vf "$vf,drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='$n':x=2:y=2:fontsize=16:fontcolor=yellow:box=1:boxcolor=black" ("$s\ck-$o\{0:D3}.png" -f $n)
  "$o$n $($v.BaseName)"
}
if ($i.L) { & ffmpeg -hide_banner -loglevel error -y -framerate 1 -i "$s\ck-L\%03d.png" -vf 'tile=4x24:padding=2' -frames:v 1 "$s\ck-L.png" }
if ($i.P) { & ffmpeg -hide_banner -loglevel error -y -framerate 1 -i "$s\ck-P\%03d.png" -vf 'tile=8x4:padding=2' -frames:v 1 "$s\ck-P.png" }
