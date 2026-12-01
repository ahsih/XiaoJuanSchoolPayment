param([string]$VideoDir, [string[]]$Names, [string]$SrtDir, [string]$OutDir, [int]$Crf = 24)
New-Item -ItemType Directory -Force $OutDir | Out-Null
Push-Location $SrtDir
foreach ($n in $Names) {
  $src = Join-Path $VideoDir "$n.mp4"
  $h = [int](& ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 $src)
  $w = [int](& ffprobe -v error -select_streams v:0 -show_entries stream=width -of csv=p=0 $src)
  $size = if ($h -gt $w) { 11 } else { 17 }
  $style = "FontName=Microsoft YaHei,FontSize=$size,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=1.6,Shadow=0.6,MarginV=31"
  & ffmpeg -hide_banner -loglevel error -y -i $src -vf "subtitles=$n.srt:force_style='$style'" -c:v libx264 -preset slow -crf $Crf -c:a copy -movflags +faststart (Join-Path $OutDir "$n.mp4")
  "{0}: {1:N1} MB -> {2:N1} MB" -f $n, ((Get-Item $src).Length/1MB), ((Get-Item (Join-Path $OutDir "$n.mp4")).Length/1MB)
}
Pop-Location

