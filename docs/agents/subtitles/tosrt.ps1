param([string]$TxtDir, [string]$SrtDir)
New-Item -ItemType Directory -Force $SrtDir | Out-Null
function Ts([double]$x) { $t = [TimeSpan]::FromSeconds($x); '{0:00}:{1:00}:{2:00},{3:000}' -f [int][math]::Floor($t.TotalHours), $t.Minutes, $t.Seconds, $t.Milliseconds }
foreach ($f in Get-ChildItem $TxtDir -Filter *.txt) {
  $out = New-Object System.Collections.Generic.List[string]; $n = 0
  foreach ($l in Get-Content -Encoding utf8 $f.FullName) {
    if ($l -match '^([\d.]+)-([\d.]+)\|(.+)$') {
      $n++; $out.Add("$n"); $out.Add("$(Ts ([double]$Matches[1])) --> $(Ts ([double]$Matches[2]))"); $out.Add($Matches[3].Trim()); $out.Add('')
    }
  }
  [IO.File]::WriteAllLines((Join-Path $SrtDir ($f.BaseName + '.srt')), $out, (New-Object Text.UTF8Encoding $false))
}
