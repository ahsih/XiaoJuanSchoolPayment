# Brief: write Chinese subtitles from Whisper transcripts

You write simplified-Chinese subtitles for videos shown on a Chinese study-abroad agency website (思达启航). The videos are schools' own videos: student interviews, school promos, campus and room tours, class clips. A local speech recogniser (Whisper) made the transcripts; they contain mishearings and hallucinated lines.

## Input

Your batch file (path given in your task) holds one block per video:

```
== <key>
<start>-<end>|<recognised text>
```

Times are seconds. Text may be English, Chinese (traditional or simplified), Japanese, Korean, Vietnamese, Russian, Portuguese, Thai, etc.

## Output

For each video worth subtitling, write `<scratchpad>\zh-rest\<key>.txt` (UTF-8) with one cue per line:

```
<start>-<end>|<简体中文>
```

- Use the transcript's own times; merge neighbouring segments into one cue when that reads better. Cues must not overlap and must stay in time order.
- Keep each cue short: about 20 Chinese characters or fewer for most cues, never more than about 30. Split long sentences into several cues by time.
- Translate meaning, not word for word. Fix obvious mishearings from context (school names: CIA, CIP, EV, BECI, CG, GLC, IMS, IU, ICL, JIC, MONOL, Philinter, Pines, SMEAG, CPI, CPILS, HELP, HANA, A&J, B'Cebu, CampusTop, QQEnglish, English Fella, iBreeze, GITC, Genius, Target, ELSA, Burlington, St Giles, ATC, Canadian Education; places: Cebu 宿务, Baguio 碧瑶, Clark 克拉克, Iloilo 怡朗, Mactan 麦克坦, Oslob 奥斯洛布, Bohol 薄荷岛, Moalboal 墨宝, Kawasan 川山瀑布, Boracay 长滩岛, Manila 马尼拉). Keep person names in Latin letters as heard; leave out a name you are unsure of.
- Leave out a passage you cannot understand rather than guess. Leave out hallucinations: repeated "Thank you", a lone "you", "*music*", "Thanks for watching", "subscribe" lines, TV/subtitle credits, and text that clearly does not fit the video.
- Do not write a file for a video that has no real speech (only music, song lyrics, hallucinations, or a few words like "hello/bye"). Never write song lyrics in any form: if people sing, write nothing for that part.

## Content rules (strict)

1. Taiwan: write 中国台湾 (never bare 台湾); Hong Kong 中国香港, Macau 中国澳门; mainland China vs Taiwan is 中国大陆 / 中国台湾. A list of where students come from says 国家和地区, never 国籍.
2. Leave out any phone number, email, WeChat, website, social-media account, street address, and any name of another agency or company that is not the school itself.
3. No absolute or promise wording: soften 第一, 唯一, 首选, 最好, 最便宜, 保证, 100%, 成功率 into ordinary wording (e.g. "best school" → 很好的学校, "best decision" → 很满意的决定). A student's own past score may stay.
4. Leave out prices, discounts, offer deadlines and fees (they change and are shown elsewhere). Leave out 免费 unless it is plainly a basic school service a student describes (you may drop the word to be safe).
5. Use Chinese currency names if money must be mentioned (美元, 比索). Brand name of the agency is 思达启航 if it ever appears (it should not).

## Report back (your final message)

Plain list, short:
- Written: number of files.
- Skipped: each key with a 3-6 word reason.
- Flags: anything a human must check (content you left out under rules 1-4, uncertain names, criticism of the school, medical or safety claims, anything sensitive). One line each, with the key.

Do not edit any other file. Do not read other batches.
