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

User rule 2026-12-04, every video on the site: Chinese subtitles never cover the English subtitles; put them directly above or directly below them.

New Chinese subtitles must not cover text already in the video (captions, name tags, keyword stickers, Chinese banners). Placement (user review 2026-12-01, WE Iloilo): Chinese subtitles always sit at the bottom; when the video has its own captions at the bottom, put the Chinese line directly above them (bottom-centre, `Alignment=2`, `MarginV` raised to clear the caption band), never at the top of the frame. In this ffmpeg build `Alignment=8` lands at the middle left, not the top, so older `T<n>` positions are worth re-checking. After burning, run `check3.ps1`: three frames per video while a Chinese cue shows. Where they overlap, re-burn from the git original with `burn-fix.ps1` and a new position; the positions now in use are in `fix-margins.json` (number = `MarginV`, `T<n>` = top of the frame). Short intro or end titles that appear for a second or two were accepted.

## New videos (user rule 2026-12-01, cheapest steps)

Every video added from now on gets Chinese subtitles before upload when it has English speech (rule in AGENTS.md). Keep it cheap:

1. Transcribe locally (`transcribe.ps1`, free, seconds). Read only the `.srt` text, not frames, to decide: no real speech (music, lyrics, a lone `you`) → upload as it is.
2. Write the Chinese `.srt` straight from that text into `subtitles/<school>/<name>.srt` (short lines, no promise wording, contacts or peers).
3. Burn in the same ffmpeg pass as the trim and compression, from the original download (never from an already compressed or subtitled copy): portrait `FontSize=11`, landscape `FontSize=23` bold (since 2026-12-02, see "Larger subtitles for phones"), `MarginV=20` portrait / 31 landscape unless the video's own captions sit there.
4. Check one small contact sheet (about five frames while cues show) for overlap with the video's own text; move the position only if they overlap.

## Keep subtitles at the bottom (user rule 2026-12-01)

Chinese subtitles go at the bottom of the frame, stacked directly above or below the video's own captions, never at the top or the middle. When a video has captions, question cards, name banners or Chinese slogans low down, put the Chinese in the free band just above or below them, with a smaller font (`MarginV/FontSize`, e.g. `52/10`) when the band is narrow. `burn-fix2.ps1` re-burns from the last pre-subtitle version in git; `fullcheck.ps1` shows three full frames per video; the positions now in use are in `bottom-margins.json`.

## Larger subtitles for phones (user decision 2026-12-02)

On phones the burned-in Chinese was too small to read and the player controls hid it (the I.BREEZE IELTS interview looked as if it had none). Landscape videos were re-burned larger; vertical videos got a 9:16 phone frame instead (`docs/agents/ph-template.md`). The Mac scripts are in `mac/`: compile the Swift tools there first (`swiftc -O zhseg.swift -o zhseg`, the same for `overlap.swift` and `ocrfull.swift`; do not commit the binaries). Each script takes a scratch folder as its first argument, with ffmpeg at `ffmpeg-dl/ffmpeg`, the fonts in `pilot/fonts` and `batch.json` (video, `.srt`, pre-subtitle commit, size) made by `originals.py`.

- Style: Hiragino Sans GB bold (Microsoft YaHei bold on Windows), `FontSize=23`, `Outline=2`, `Shadow=0.6`; libx264 `-crf 24 -preset medium`, audio copied, `+faststart`. Always from the pre-subtitle original in git. Each cue is broken into at most two lines by `wrap_srt.py` (word boundaries from `zhseg.swift`); the `.srt` files in the school folders now hold those line breaks.
- Position: each video keeps the bottom position it had (`measure.py` measured the old subtitles), listed in `large-margins.json` (`MarginV` in libass units of a 288-high frame; 31 puts the bottom of the Chinese at 89% of the height).
- Cover check: `scan.py` and `overlap.swift` read the original frames once per second while a cue shows (macOS Vision OCR) and list text boxes the new block covers; `hitsheets.py` and `peek.py` show them. Scene text (T-shirts, lanyards, signs, posters, books, maps, certificates, logos on walls) may be covered; captions, name cards, question cards, labels and keyword stickers may not.
- Placement: `place.py` with `place-plan.json`. 20 videos whose own captions collided got a new base position directly above their captions (for example EV `power-speaking` and `student-ella` 78, the QQ English CampusTop films 48 to 52, IMS 37). Single cues move only inside time windows checked by eye: to the nearest free position in the lower part of the frame, else one line per screen, else font 20, 18 or 16; `manual` entries were placed by hand, some with side margins to clear a corner name card or sticker. Every moved cue was checked on `placesheets.py` sheets, and `residual.py` then listed every cue of the final burn that still covers OCR text; the name cards, labels and captions among them got `manual` entries. These 70 videos were burned from the `.ass` files beside their `.srt` (`burn_placed.py`); the others from the `.srt` with `batch_burn.py`. `verifyburn.py` compares frames of each burned file with the original plus its current `.ass` at every moved cue (a wrong position shows as several percent of strongly different pixels, a match as 0); all 70 matched.
- Left as they were: vertical videos, CIA (locked), five videos with no pre-subtitle original in git (PINES `cafe-flouri`; WE Iloilo `airport-pickup-2022`, `campus-tour`, `christmas-skit-2019`, `spelling-contest-2022`), and Cebu Blue Ocean `student-interview-diving` (deleted 2026-12-04, a mainland Chinese student).
- Accepted: short intro and end title cards, and a few full-screen graphics with no free band (the BECI City timetable and title animation, the GLC and IMS wall logos).


## Mac without ffmpeg (2026-12-04)

This Mac has no ffmpeg or Whisper. Videos downloaded with yt-dlp (720p avc1 video and m4a audio as two files) are checked and rendered with the Swift tools in `mac/`; compile each with `swiftc -O <tool>.swift -o <tool>` in a scratch folder.

- `vscan`: OCR text and QR codes every few seconds, plus a contact sheet. `vocrfind <video> <t0> <t1> <fps> <regex>`: boxes of matching text (school websites, addresses, names). `vframes`: a sheet of frames at given times. `vposter`: one poster frame.
- `vrender <video> <audio> <srt> <boxes|-> <out.mp4> <seconds> <bottom>`: burns the `.srt` in Hiragino Sans GB bold with its bottom at the given fraction of the height. A cue starting with `{b=0.72}` sits higher, for example above a question card. It also pixelates boxes given as `t0 t1 x0 y0 x1 y1 [p|g] [end rect]` (fractions of the frame from the top left; `g` is a gray mosaic, and the optional end rect moves the box). The output is 1 Mbps H.264 with the audio copied. Use the real length from `afinfo` on the audio, because AVFoundation reports these files at double length.
- `cues_to_srt.py`: turns `start-end|text` lines (seconds, ` / ` for a line break) into `.srt`.
- Check the output: run `vocrfind` on it for the mosaicked text (it must find nothing) and look at `vframes` at the cue and box times.
