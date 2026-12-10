# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your ElevenLabs recording from 6:14 PM (`voice/elevenlabs-original.wav`, 53.1 s), used as recorded.

**Listen:** there are two versions, as in episodes 10–12; pick one.

| Version | File | Length | What's done |
|---|---|---|---|
| **A: natural speed** (the house rule; recommended) | `voice/full.mp3` | **41.1 s** | Silence trimmed and four extra sounds cut out. Every line at the speed you recorded it. Inside the 40–50 s target. |
| **B: even speed** | `voice/full-even-speed.mp3` | **41.1 s** | As A, plus the same gentle WSOLA speed change as episodes 10–12 (at most ×1.20 faster or ×0.92 slower per line). Your take was already even, so B is almost the same as A: only the hook is slightly faster. |

## Four extra sounds, cut out

| Where | What it was | Fixed |
|---|---|---|
| before n0 "I cancelled..." | a laugh, "Hahaha" | Cut, so the video starts right on "I" |
| before n4 "There's even..." | a short click or breath | Cut with its pause |
| after n11 "...kilometres." | a short click or breath | Cut with its pause |
| before n13 "Still genius." | a short click or breath | Cut with its pause |

Each sat in a pause, so it came out cleanly, with a 6 ms fade at each cut. The joined track was re-checked with a larger speech-to-text model, and none of them is heard. **No re-record needed.** No expression tag was read aloud this time.

## What I did to the recording (both versions)

**Pitch is never changed.**

1. **Dead air cut: 53.1 s down to 41.1 s.**
   - Pauses between lines went from about 1–1.5 s down to 0.06–0.10 s.
   - Pauses inside a line are capped at 0.24 s after a full stop and 0.20 s elsewhere. The two breaths inside the hook are trimmed with their pauses, so the hook is tight.
   - **The comic beats keep more room (0.22–0.30 s) so they land:**
     - "data now. | Genius."
     - "about an | hour."
     - "Problem two: | hawks. | Half my packets..."
     - "Wait. | Has a pigeon..."
     - "Plot twist: | yes."
     - "the internet sent... | four percent."
     - "Still genius. | So tomorrow..."
   - Only truly silent audio (or a marked breath) was removed, with 6 ms fades at every cut so there are no clicks.
2. **No lines cut:** all 14 lines are in.
3. **Levels:** one volume level per line (the hook 1.5 dB louder) and a safety limiter. The final mix goes to −16 LUFS with peaks at or below −2 dBFS.

## Checks

**Words:** every scripted word is there, and no extra words. The checker's "fails" are only spelling: speech-to-text writes "canceled", "3", "80", "kilometer" and "4%". The captions use the script's spelling ("cancelled", "three", "eighty", "kilometres", "four percent").

**Retention gate:**

| Check | A (natural) | Target |
|---|---|---|
| First word | 0.00 s | ≤ 0.1 s |
| Pace | 2.66 words a second | ≥ 2.8 |
| Voice coverage | 97 % | ≥ 75 % |
| Longest gap | 0.10 s | ≤ 0.6 s |

The pace is a little under the target, like episodes 11 and 12's A, which you picked. B can't fix it here, because your lines were already evenly paced.

**Pitch "thin" flags** on the hook (220 Hz) and "There's even an official internet standard" (195 Hz) are your excited, smug delivery. They're expressive, not a problem.

**Next:** pick A or B, and I'll start the storyboard (Stage 3).
