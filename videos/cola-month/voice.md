# Stage 2: voice-over (your AI Studio take, cut for pace)

**Voice:** your AI Studio recording (Gemini TTS, voice **Rasalgethi**, 10 Dec 2026, 6:10 PM), saved as `voice/aistudio-original.wav` (49.8 s, 24 kHz mono). All 96 words are there, in script order, and all 15 lines are kept.

**Listen:** `voice/full.mp3` (43.7 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** cuts and volume only.
- **Speed:** not changed. No stretching, and the pitch is never touched.
- **Dead air:** cut from 49.8 s to 43.7 s. Pauses between lines are now 0.08–0.14 s; pauses inside a line are capped at 0.24 s after a full stop and 0.20 s elsewhere.
- **Comic beats keep more room:** "for a month. | Genius.", "My teeth: | sad.", "My gums bleed. | Genius." (0.4 s), "Still genius. | So tomorrow...".
- **Kept sounds:** your sigh ("ugh") before "My teeth: sad." It's the expression tag, and it's funny there.
- **Volume:** one level per line. The hook (n0) is 1.5 dB louder, and "My gums bleed" 1 dB louder.
- **Clean splices:** 6 ms fades at every cut, so there are no clicks.

| Line | Text | Starts at (s) | Length (s) |
|---|---|---|---|
| n0 | I'm only drinking cola for a month. Genius. | 0.00 | 4.35 |
| n1 | Drinks are food. Look: energy! | 4.45 | 2.62 |
| n2 | One can: about thirty-five grams of sugar. | 7.16 | 2.75 |
| n3 | That's more than a whole day's ideal limit. | 10.01 | 2.54 |
| n4 | Problem one: cola is acidic. Like lemon juice. | 12.64 | 3.61 |
| n5 | Every sip is a twenty-minute acid attack. | 16.33 | 2.98 |
| n6 | My teeth: sad. | 19.41 | 2.09 |
| n7 | Problem two: zero protein. Zero vitamins. | 21.62 | 3.33 |
| n8 | So my body starts eating my muscles. | 25.03 | 2.39 |
| n9 | Week four: no vitamin C. Hello, pirate disease. | 27.53 | 3.56 |
| n10 | My gums bleed. Genius. | 31.22 | 2.15 |
| n11 | Twist: diet cola wouldn't save my teeth. | 33.47 | 2.94 |
| n12 | No sugar, but still acidic. | 36.53 | 1.68 |
| n13 | Good news: teeth don't melt overnight. That's a myth. | 38.30 | 2.77 |
| n14 | Still genius. So tomorrow... | 41.21 | 2.33 |

**Voice check (`build/voice_qa.py`):**
- **Words:** all 96 heard correctly. The check writes numbers as digits ("35", "0", "4"), which is the same words.
- **The sigh** shows up as an extra "ugh"; that's on purpose.
- **Pitch flagged as "thin":** expected. Rasalgethi simply sits higher than the old voice the check was tuned for.
- **One fix:** speech-to-text put "So" too early (inside "vitamins"), so I placed the cut by ear from the audio level, not the transcript. Both lines are complete.

**Files:** `voice/aistudio-original.wav` (your take, untouched), `voice/full.mp3`, `build/audio/vo/n0–n14.wav`, `build/audio/vo/lines.json` (caption word times), `build/events.json` (line start times). Cutting script: `build/split_voice.py`.
