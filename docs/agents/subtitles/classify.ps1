$s = 'C:\Users\ahsih\AppData\Local\Temp\claude\390576ced7c8b155\59889562-0878-458a-8766-2601d752a296\scratchpad'
$junk = '^(\W*(music|musik|thank you|thanks|you|bye|bye bye|outro music|applause|laughter|silence|okay|ok|yeah|hello|hi|wow)\W*)+$|^[\W\d]*$|subscribe|Субтитры|Редактор|独播剧场|字幕|thanks for watching|amara\.org'
$rows = foreach ($f in Get-ChildItem "$s\srt-rest\*.srt") {
  $text = Get-Content -Encoding utf8 $f.FullName | Where-Object { $_ -and $_ -notmatch '^\d+$' -and $_ -notmatch '-->' }
  $real = @($text | Where-Object { $_.Trim() -notmatch $junk } | Select-Object -Unique)
  $joined = $real -join ' '
  $cjk = ([regex]::Matches($joined, '[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]')).Count
  $words = ([regex]::Matches(($joined -replace '[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]', ' '), '[A-Za-z\u00C0-\u024F\u0400-\u04FF]+')).Count + [int]($cjk / 2)
  [pscustomobject]@{ key = $f.BaseName; words = $words }
}
$rows | Sort-Object words -Descending | ForEach-Object { "$($_.words) $($_.key)" } | Set-Content -Encoding utf8 "$s\speech-rank.txt"
"total $($rows.Count); >=40 words: $(($rows | ? words -ge 40).Count); 15-39: $(($rows | ? { $_.words -ge 15 -and $_.words -lt 40 }).Count); <15: $(($rows | ? words -lt 15).Count)"
