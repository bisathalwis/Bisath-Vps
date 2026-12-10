# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your ElevenLabs recording from 7:40 AM (`voice/elevenlabs-original.wav`, 70.1 s), used as recorded.

**Listen:** there are two versions, as in episode 10; pick one.

| Version | File | Length | What's done |
|---|---|---|---|
| **A: natural speed** (the house rule) | `voice/full.mp3` | **50.9 s** | Silence trimmed and the spoken tags cut out. Every line at the speed you recorded it. |
| **B: even speed** (what you picked for episode 10) | `voice/full-even-speed.mp3` | **45.6 s** | As A, plus the same gentle WSOLA speed change as episode 10: at most ×1.20 faster or ×0.92 slower per line. |

## One problem fixed: ElevenLabs read four tags aloud

ElevenLabs spoke four of the expression tags instead of acting them:

| Where | What it said | Fixed |
|---|---|---|
| n1, between "night." and "Free" | "Smug." | Cut out |
| before n4 "My house uses..." | "Matter of fact," | Cut out |
| before n13 "Plot twist..." | "Amazed," | Cut out |
| before n14 "Turnspit dogs..." | "Matter of fact," | Cut out |

Each sat in its own pause, so it came out cleanly. I cut it with the silence around it and a 6 ms fade at each cut. Two speech-to-text models were run over the joined track, and neither hears any tag. **No re-record needed.**

**For next time:** ElevenLabs tends to read a tag aloud when it starts a line ("Matter of fact,") or sits between two sentences on its own ("Smug."). In future scripts I'll use fewer tags and only ones v3 knows well, such as `<excited>`, `<sarcastic>`, `<curious>` and `<whispers>`.

## What I did to the recording (both versions)

**Pitch is never changed.**

1. **Dead air cut: 70.1 s down to 50.9 s.**
   - Pauses between lines went from about 1–1.6 s down to 0.06–0.12 s.
   - Pauses inside a line are capped at 0.24 s after a full stop and 0.20 s elsewhere.
   - **The comic beats keep more room (0.24–0.30 s) so they land:**
     - "hamster wheel. | Genius."
     - "it works! | The light's on."
     - "So I just need... | a few thousand hamsters."
     - "kilos. | Every day."
     - "Wait. | What if..."
     - "tried that... | with dogs."
     - "took their job. | Relatable."
     - "Still genius. | So tomorrow..."
   - Only truly silent audio was removed, with 6 ms fades at every cut so there are no clicks.
2. **No lines cut:** all 17 lines are in.
3. **Levels:** one volume level per line (the hook 1.5 dB louder) and a safety limiter. The final mix goes to −16 LUFS with peaks at or below −2 dBFS.

## Checks

**Words:** every scripted word is there, and no extra words.
- Numbers are heard as digits ("1,200", "15,000", "150"); that's just how speech-to-text writes them. The captions will say TWELVE HUNDRED, FIFTEEN THOUSAND and A HUNDRED AND FIFTY.
- **"Turnspit"** comes out a little soft right after "...with dogs." On its own line it's heard as "Turn spit", but in the joined track one checker heard "Earned spit". Give it a listen at about 0:42 (A) or 0:38 (B).
- **"Hamsters"** at the start of n1 was heard as "Hempsters" by one checker. It sounds like your normal pronunciation; listen at about 0:05.

**Retention gate:**

| Check | A (natural) | B (even speed) | Target |
|---|---|---|---|
| First word | 0.00 s | 0.00 s | ≤ 0.1 s |
| Pace | 2.52 words a second | 2.80 words a second | ≥ 2.8 |
| Voice coverage | 97 % | 97 % | ≥ 75 % |
| Longest gap | 0.12 s | 0.12 s | ≤ 0.6 s |
| Tail | 0.20 s | 0.21 s | ≤ 0.3 s |

**Pace:** A is under the pace target, like episode 10's A. The slowest lines are the deadpan ones (n3, n6, n16) and the hook. B fixes it by speeding up 9 lines by up to ×1.20 and slowing 4 fast ones (n10, n11, n12, n15) by up to ×0.92.

**Next:** tell me A or B (or which lines to re-record), and I'll start Stage 3: the storyboard.
