# Stage 2: voice-over (your AI Studio take, cut for pace)

**Voice:** your AI Studio recording (Gemini TTS, voice **Rasalgethi**, 10 Dec 2026, 11:41 AM), saved as `voice/aistudio-original.wav` (55.4 s, 24 kHz mono). All 105 words are there, in script order, and all 15 lines are kept.

**Listen:** `voice/full.mp3` (47.5 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** cuts and volume only.
- **Speed:** not changed. No stretching, and the pitch is never touched.
- **Dead air:** cut from 55.4 s to 47.5 s.
  - Pauses between lines: about 0.6–1.3 s in the take, now 0.08–0.14 s.
  - Pauses inside a line: capped at 0.24 s after a full stop and 0.20 s elsewhere.
- **Comic beats keep more room,** so they land: "Free time travel. | Genius.", "call this | spaghettification", "I'm a noodle. | A genius noodle.", "Slowly going red. | Then gone.", "Exactly the same. | Just dark.", "Still genius. | So tomorrow...".
- **Kept sounds:** the gasp before "I'm a noodle" and the sigh before "Slowly going red".
- **Volume:** one level per line, so every line sits at the same loudness. The hook (n0) is 1.5 dB louder, and the noodle line 1 dB louder.
- **Clean splices:** 6 ms fades at every cut, so there are no clicks.

| Line | Text | Starts at (s) | Length (s) |
|---|---|---|---|
| n0 | I'm jumping into a black hole. Free time travel. Genius. | 0.00 | 5.96 |
| n1 | Near a black hole, time really slows down. | 6.06 | 3.65 |
| n2 | One hour for me, years for everyone else. | 9.79 | 2.93 |
| n3 | Problem one: I picked a small black hole. | 12.82 | 2.81 |
| n4 | It pulls my feet harder than my head. | 15.71 | 2.21 |
| n5 | Scientists call this... spaghettification. | 18.00 | 3.17 |
| n6 | I'm a noodle. A genius noodle. | 21.27 | 3.30 |
| n7 | Problem two: from outside, I never get in. | 24.69 | 2.54 |
| n8 | My friends see me freeze at the edge. | 27.31 | 2.27 |
| n9 | Slowly going red. Then gone. | 29.67 | 3.23 |
| n10 | Good news: a giant one won't stretch me there. | 33.05 | 2.44 |
| n11 | Bad news: nothing comes back out. Not even light. | 35.58 | 3.32 |
| n12 | Twist: if the Sun became a black hole... | 39.02 | 2.63 |
| n13 | Earth would keep orbiting. Exactly the same. Just dark. | 41.75 | 3.63 |
| n14 | Still genius. So tomorrow... | 45.53 | 1.76 |

**Voice check (`build/voice_qa.py`):**
- **Words:** all 105 heard correctly.
- **Pitch flagged as "thin":** expected. The check was tuned for your old ElevenLabs voice; Rasalgethi simply sits higher.
- **"Slow" lines** (n0, n1, n6, n9, n14) are your deliberate drawn-out delivery ("Genius.", "noodle", "Then gone."), so I left them.
- **"call this... spaghettification" has almost no pause in the take,** so I can't add a clean beat there. The picture gives the beat instead: the stretch starts on the word.
  - If you want the spoken pause, re-run only that line in AI Studio and send it. I'll swap it in.
- **Length:** 47.5 s, a bit over the script's estimate but inside our 40–50 s range. Nothing is sped up.

**Files:** `voice/aistudio-original.wav` (your take, untouched), `voice/full.mp3`, `build/audio/vo/n0–n14.wav`, `build/audio/vo/lines.json` (caption word times), `build/events.json` (line start times). Cutting script: `build/split_voice.py`.
