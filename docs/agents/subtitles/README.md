# Chinese subtitles for student videos

Pilot: B'Cebu, 2026-11-30. Cost: under 1% of the weekly Pro limit for four videos.

1. `transcribe.ps1 -VideoDir <dir> -Names a,b -OutDir <scratch>`: ffmpeg 8's built-in `whisper` filter with `%USERPROFILE%\whisper-models\ggml-large-v3-turbo-q5_0.bin` (from huggingface.co/ggerganov/whisper.cpp). Runs locally in seconds per video.
2. Write the Chinese `.srt` from the transcript: fix mishearings, drop Whisper hallucinations (`Thank you for watching` repeats, a lone `you`, TV titles), keep lines short (about 20 characters landscape). Check for school contacts, peer agencies and promise wording (AGENTS.md rules 2 and 6).
3. `burn.ps1 -VideoDir <dir> -Names a,b -SrtDir <srt dir> -OutDir <scratch>`: Microsoft YaHei, `MarginV=31` so Chinese sits above captions already at the bottom of 720p videos. Check one cropped frame, then copy over the originals with the same file names.
4. Keep the `.srt` files in `subtitles/<school>/` and note the change in the school's record.

CIA videos are locked; ask the user before subtitling them.

## All schools (2026-11-30)

Done for 64 student videos (B'Cebu, BECI, Burlington, CG, CIP, EV, English Fella, GLC, HANA, HELP, IMS, IU, Philinter, MONOL, St Giles); each school's record lists its videos and the ones left out. CIA was skipped (locked).

- `transcribe-all.ps1` transcribes every matching video; `burn-all.ps1` writes `.srt` from compact `start-end|text` files (`tosrt.ps1`) and burns them.
- Positions: landscape `MarginV=31`, or 45 for English Fella, Philinter, CIP and BECI EOP (taller captions); portrait font 11 with `MarginV=75`, or 35 for Burlington, IU and the MONOL Brazil vlog. Check a cropped frame per school, because each school's own captions sit at a different height.
- Always burn from the original video in git (`git show HEAD~:<path>` before the subtitle commit), never from an already-subtitled file, or the Chinese appears twice.
- Taiwan wording applies (中国台湾); student superlatives such as "best choice" were softened to fit AGENTS.md rule 6; song lyrics are never subtitled.

## All other videos with speech (2026-12-01)

Every non-CIA video was transcribed (`transcribe-rest.ps1`, 410 videos), ranked by real speech (`classify.ps1`; under about 15 words means music or Whisper hallucination), and the 174 with speech were translated by six Sonnet subagents following `brief.md`. 100 videos got subtitles; the rest were music, song lyrics or unusable audio. Four were left alone because they already carry Chinese subtitles (`iu-dorm-talk`, `iu-meals-talk`, `icl-dorm-tour`, `beci-eop/three-campuses`).

- `burn-rest.ps1` burns from the original files using `rest-map.txt`-style keys; per-video positions that differ from the defaults are in `rest-margins.json` (60 for landscape videos with large captions, 20 or 110 for portrait videos whose captions or Chinese banners sit low).
- `check-rest.ps1` builds contact sheets with one frame per video while a Chinese cue is shown; check every sheet before copying files into the site.

## Do not cover the video's own text (user rule 2026-12-01)

New Chinese subtitles must not cover text already in the video (captions, name tags, keyword stickers, Chinese banners). Placement (user review 2026-12-01, WE Iloilo): Chinese subtitles always sit at the bottom; when the video has its own captions at the bottom, put the Chinese line directly above them (bottom-centre, `Alignment=2`, `MarginV` raised to clear the caption band), never at the top of the frame. In this ffmpeg build `Alignment=8` lands at the middle left, not the top, so older `T<n>` positions are worth re-checking. After burning, run `check3.ps1`: three frames per video while a Chinese cue shows. Where they overlap, re-burn from the git original with `burn-fix.ps1` and a new position; the positions now in use are in `fix-margins.json` (number = `MarginV`, `T<n>` = top of the frame). Short intro or end titles that appear for a second or two were accepted.

## New videos (user rule 2026-12-01, cheapest steps)

Every video added from now on gets Chinese subtitles before upload when it has English speech (rule in AGENTS.md). Keep it cheap:

1. Transcribe locally (`transcribe.ps1`, free, seconds). Read only the `.srt` text, not frames, to decide: no real speech (music, lyrics, a lone `you`) → upload as it is.
2. Write the Chinese `.srt` straight from that text into `subtitles/<school>/<name>.srt` (short lines, no promise wording, contacts or peers).
3. Burn in the same ffmpeg pass as the trim and compression, from the original download (never from an already compressed or subtitled copy): portrait `FontSize=11`, landscape 17, Microsoft YaHei, `MarginV=20` portrait / 31 landscape unless the video's own captions sit there.
4. Check one small contact sheet (about five frames while cues show) for overlap with the video's own text; move the position only if they overlap.

## Keep subtitles at the bottom (user rule 2026-12-01)

Chinese subtitles go at the bottom of the frame, stacked directly above or below the video's own captions, never at the top or the middle. When a video has captions, question cards, name banners or Chinese slogans low down, put the Chinese in the free band just above or below them, with a smaller font (`MarginV/FontSize`, e.g. `52/10`) when the band is narrow. `burn-fix2.ps1` re-burns from the last pre-subtitle version in git; `fullcheck.ps1` shows three full frames per video; the positions now in use are in `bottom-margins.json`.
