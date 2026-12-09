# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your ElevenLabs recording from 6:21 PM (`voice/elevenlabs-original.wav`, 68.4 s), used as recorded.

**Listen:** there are two versions; pick one.

| Version | File | Length | What's done |
|---|---|---|---|
| **A: natural speed** (the house rule) | `voice/full.mp3` | **49.2 s** | Silence trimmed only. Every line at the speed you recorded it. |
| **B: even speed**, as in episode 8 | `voice/full-even-speed.mp3` | **42.2 s** | As A, plus each line brought towards one steady speed: pitch and formants kept, at most +35 % / −15 % per line. |

## What I did to the recording (both versions)

**Pitch is never changed.**

1. **Dead air cut: 68.4 s down to 49.2 s.**
   - Pauses between lines went from about 1–1.7 s down to 0.06–0.12 s.
   - Pauses inside a line are capped at 0.24 s after a full stop and 0.20 s elsewhere.
   - **The comic beats keep more room (0.20–0.30 s) so they land:**
     - "with the fridge. | Genius."
     - "Door open... | free air-con."
     - "it works! | My face is freezing."
     - "kitchen heat... | into my kitchen."
     - "nonstop. | More heat."
     - "cooling down. | It's warming up."
     - "Wait. | What if..."
     - "Plot twist: | the first one..."
     - "Still genius. | So tomorrow..."
   - **A breath in the "fridge. | Genius." beat was cut.** That made the hook 0.6 s shorter.
   - Only truly silent audio was removed, with 6 ms fades at every cut so there are no clicks.
2. **No lines cut:** all 16 lines are in.
3. **Levels:** one volume level per line and a safety limiter. The final mix goes to −16 LUFS with peaks at or below −2 dBFS.

## Checks

**Words:** every scripted word is there.
- **"Genius."** in the first line: the speech-to-text missed it in the full take, but it's clearly in the audio (4.96–5.8 s). A second pass on that part heard it.
- **n1 "Fridges make cold":** on the cut line the checker heard "Bridges", but on the full take it heard "Fridges". It's probably fine; give it a listen.
- **n14 "Nineteen-oh-two"** is heard as "1902". That's just how it's written; the caption will say NINETEEN-OH-TWO.

**Retention gate (version A):**

| Check | Result | Target |
|---|---|---|
| First word | 0.00 s | ≤ 0.1 s |
| Pace | 2.56 words a second | ≥ 2.8 (under; version B: about 3.0) |
| Voice coverage | 97 % | ≥ 75 % |
| Longest gap | 0.12 s | ≤ 0.6 s |
| Tail | 0.20 s | ≤ 0.3 s |

**Slow spots in A** (all three are fixed by version B, or by a re-take of just those lines):
- **n0, the hook** (1.7 words a second): "I'm..." is drawn out (0.8 s). This matters most, because the opening should be the punchiest line.
- **n12 "I just... invented"**: "just" is held for about 1 s. It isn't silence, so it can't be trimmed without a speed change.
- **n7 "Plus... its motor"** (2.2 words a second).

**The pitch check flags "thin" on some lines (190–226 Hz).** That's the excited delivery of your ElevenLabs voice, and I don't change pitch, so I'm leaving it as recorded.
