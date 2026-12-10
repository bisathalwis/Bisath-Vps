# Stage 2: voice-over (your AI Studio take, cut for pace)

**Voice:** your AI Studio recording (Gemini TTS, voice **Rasalgethi**, 10 Dec 2026, 11:35 PM), saved as `voice/aistudio-original.wav` (61.5 s, 24 kHz mono). All 98 words are there, in script order, and all 16 lines are kept.

**Listen:** `voice/full.mp3` (43.2 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** cuts and volume only.
- **Speed:** not changed. No stretching, and the pitch is never touched.
- **Dead air:** cut from 61.5 s to 43.2 s. Pauses between lines are now 0.06–0.14 s; pauses inside a line are capped at 0.24 s after a full stop and 0.20 s elsewhere.
- **Comic beats keep more room:** "again. | Genius." (with your little laugh), "Day two: | why did I walk in here?" (0.45 s), "the wallpaper is waving at me. | ...Genius." (0.4 s), "teenager. | For a science fair.", "Still genius. | So tonight...".
- **Breaths:** three breaths inside long pauses were trimmed with the pause ("Day two: | why", "Twist: | the record", "genius. | So").
- **Kept sounds:** your short laugh before the first "Genius." It's the expression tag, and it sells the cocky opening.
- **Volume:** one level per line. The hook (n0) is 1.5 dB louder, and "the wallpaper is waving at me" 1 dB louder.
- **Clean splices:** 6 ms fades at every cut, so there are no clicks.

| Line | Text | Starts at (s) | Length (s) |
|---|---|---|---|
| n0 | I'm never sleeping again. Genius. | 0.00 | 3.93 |
| n1 | Eight extra hours a day. Look: productive! | 4.05 | 3.29 |
| n2 | Night one: coffee, to-do list, unstoppable. | 7.44 | 4.14 |
| n3 | Next morning: my reactions are slower. | 11.68 | 2.62 |
| n4 | Like I'm over the drink-drive limit. | 14.37 | 2.16 |
| n5 | And my brain takes naps without asking. | 16.59 | 2.23 |
| n6 | Microsleeps. A few seconds. Eyes open. | 18.93 | 2.21 |
| n7 | Day two: why did I walk in here? | 21.24 | 2.73 |
| n8 | Because my brain saves memories while I sleep. | 24.07 | 2.30 |
| n9 | No sleep, no saving. | 26.45 | 1.58 |
| n10 | Day three: the wallpaper is waving at me. | 28.13 | 3.18 |
| n11 | ...Genius. | 31.71 | 1.17 |
| n12 | Twist: the record is about eleven days. | 32.99 | 2.81 |
| n13 | Set by a teenager. For a science fair. | 35.90 | 2.15 |
| n14 | Turns out sleep isn't wasted time. It's maintenance. | 38.17 | 2.76 |
| n15 | Still genius. So tonight... | 41.06 | 1.90 |

**Voice check (`build/voice_qa.py`):**
- **Words:** all 98 present. The check writes numbers as digits ("3", "11"), which is the same words.
- **Two places speech-to-text got wrong, fixed by the audio level:** it missed the first "Genius." (it sits after your laugh, at 3.0 s), and it put "for" before the pause after "teenager". Both lines are complete and the captions follow the audio.
- **"Microsleeps":** it's in the take (heard as "Micro sleeps" in the full transcript). On its own the check hears the fast "Mi-" as "Gross", so it flags it; by level and in context the word is whole.
- **Pitch flagged as "thin" on "...Genius." and "Set by a teenager":** expected; that's your delivery going up for the joke.
- **Slow pace flagged on n1/n2:** on purpose ("Look: productive!", "coffee, to-do list, unstoppable" are read as a proud list).

**Files:** `voice/aistudio-original.wav` (your take, untouched), `voice/full.mp3`, `build/audio/vo/n0–n15.wav`, `build/audio/vo/lines.json` (caption word times), `build/events.json` (line start times). Cutting script: `build/split_voice.py`.
