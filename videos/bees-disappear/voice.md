# Stage 2: voice-over (your AI Studio take, cut for pace)

**Voice:** your AI Studio recording (Gemini TTS, voice **Rasalgethi**, 10 Dec 2026, 7:37 AM), saved as `voice/aistudio-original.wav` (52.8 s, 24 kHz mono). All 103 words are there, in script order, and all 15 lines are kept.

**Listen:** `voice/full.mp3` (42.8 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** cuts and volume only.
- **Speed:** not changed. No stretching, and the pitch is never touched.
- **Dead air:** cut from 52.8 s to 42.8 s.
  - Pauses between lines: about 1–1.5 s in the take, now 0.08–0.14 s.
  - Pauses inside a line: capped at 0.24 s after a full stop and 0.20 s elsewhere.
  - The quiet breath in "Problem two: | bees evolved" was trimmed with that pause.
- **Comic beats keep more room,** so they land:
  - "No more stings. | Genius." (0.32 s, with your little laugh kept)
  - "Bread? Fine. | Wheat..."
  - "Worth it. | No more stings."
  - "Good news: chocolate's safe. | Tiny flies..."
  - "Twist: | there are..."
  - "Still genius. | So tomorrow..."
- **The gasp** before "The wasps are still here." is kept at the start of that line.
- **Volume:** one level per line, so every line sits at the same loudness. The hook (n0) is 1.5 dB louder, and the wasp line 1 dB louder.
- **Clean splices:** 6 ms fades at every cut, so there are no clicks.

| Line | Text | Starts at (s) | Length (s) |
|---|---|---|---|
| n0 | I'm deleting every bee on Earth. No more stings. Genius. | 0.00 | 5.14 |
| n1 | Bread? Fine. Wheat, rice and corn don't need bees. | 5.24 | 2.70 |
| n2 | Most of our food, by weight: safe. Easy. | 8.02 | 2.39 |
| n3 | Problem one: three in four main food crops do better with pollinators. | 10.51 | 4.31 |
| n4 | Apples, blueberries, almonds: crash. | 14.92 | 2.54 |
| n5 | My breakfast is now... beige. | 17.57 | 1.76 |
| n6 | Worth it. No more stings. | 19.45 | 1.30 |
| n7 | Problem two: bees evolved from hunting wasps. | 20.85 | 3.16 |
| n8 | Basically, wasps that went vegetarian. | 24.09 | 2.29 |
| n9 | I deleted the vegetarians. | 26.47 | 1.96 |
| n10 | The wasps are still here. | 28.57 | 1.79 |
| n11 | Good news: chocolate's safe. Tiny flies pollinate it. | 30.50 | 3.37 |
| n12 | Twist: there are over twenty thousand kinds of bee. | 33.97 | 3.86 |
| n13 | Most live alone. Male bees can't even sting. | 37.91 | 2.58 |
| n14 | Still genius. So tomorrow... | 40.60 | 2.04 |

**Voice check (`build/voice_qa.py`):**
- **Words:** all correct when heard by the larger speech model.
  - The small model heard "kinds of beef". It's the soft breathy end of "bee"; the full-take transcript hears "bee".
  - Worth a listen at 37.7 s.
- **Pitch flagged as "thin":** expected. The check was tuned for your old ElevenLabs voice; Rasalgethi simply sits higher, and that isn't a fault.
- **"now... beige" has no pause in the take.** The voice glides straight from "now" into "beige", so I can't add a clean beat there without an audible splice. The picture gives the beat instead: the breakfast drains to beige on "beige".
  - If you want the spoken pause, re-run only that line in AI Studio as "My breakfast is now... ... beige." and send it. I'll swap it in.

**Files:** `voice/aistudio-original.wav` (your take, untouched), `voice/full.mp3`, `build/audio/vo/n0–n14.wav`, `build/audio/vo/lines.json` (caption word times), `build/events.json` (line start times). Cutting script: `build/split_voice.py`.
