# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your ElevenLabs recording from 1:00 PM (`voice/elevenlabs-original.wav`, 62.3 s), used as recorded.

**Listen:** there are two versions, as in episodes 10 and 11; pick one.

| Version | File | Length | What's done |
|---|---|---|---|
| **A: natural speed** (the house rule; recommended) | `voice/full.mp3` | **44.5 s** | Silence trimmed and three extra sounds cut out. Every line at the speed you recorded it. Already inside the 40–50 s target. |
| **B: even speed** | `voice/full-even-speed.mp3` | **40.8 s** | As A, plus the same gentle WSOLA speed change as episodes 10 and 11: at most ×1.20 faster or ×0.92 slower per line. |

## Three extra sounds, cut out

| Where | What it said | Fixed |
|---|---|---|
| before n0 "I'm saving..." | a laugh, "Haha!" | Cut, so the video starts right on "I'm" |
| n1, between "fee." and "Nobody" | a smug "huh" | Cut |
| before n12 "Plot twist..." | "Amazed." (the expression tag read aloud) | Cut, with the breath after it |

Each sat in its own pause, so it came out cleanly: I cut it with the silence around it and a 6 ms fade at each cut. The joined track was re-checked with a larger speech-to-text model, and none of the three is heard. **No re-record needed.**

**For next time:** ElevenLabs read `<amazed>` aloud again, as in episode 11, when it started a line. I'll drop `<amazed>` from future scripts and start lines with tags it acts reliably, such as `<excited>` or `<deadpan>`.

## What I did to the recording (both versions)

**Pitch is never changed.**

1. **Dead air cut: 62.3 s down to 44.5 s.**
   - Pauses between lines went from about 1–1.5 s down to 0.06–0.10 s.
   - Pauses inside a line are capped at 0.24 s after a full stop and 0.20 s elsewhere. The breath after "Problem two." is trimmed with its pause.
   - **The comic beats keep more room (0.22–0.30 s) so they land:**
     - "floppy disks. | Genius."
     - "could take... | three days."
     - "Wait. | Who still uses..."
     - "floppies... | until 2019."
     - "Their reason? | It still works."
     - "Still genius. | So tomorrow..."
   - Only truly silent audio was removed, with 6 ms fades at every cut so there are no clicks.
2. **No lines cut:** all 16 lines are in.
3. **Levels:** one volume level per line (the hook 1.5 dB louder) and a safety limiter. The final mix goes to −16 LUFS with peaks at or below −2 dBFS.

## Checks

**Words:** every scripted word is there, and no extra words.
- Numbers are heard as digits ("1.4", "3,000", "6,000", "40"); that's just how speech-to-text writes them. The captions will spell them as in the script.
- **"Their reason?"** The small checker heard "There isn't?", but the larger model hears "Their reason?" both on the line alone and in the joined track. Give it a listen at about 0:41 (A).
- **"Finding one selfie"** was heard as "Sending one selfie" once in A (and as "Finding" in B and in the original take). Listen at about 0:28 (A).

**Retention gate:**

| Check | A (natural) | Target |
|---|---|---|
| First word | 0.00 s | ≤ 0.1 s |
| Pace | 2.59 words a second | ≥ 2.8 (B is faster) |
| Voice coverage | 97 % | ≥ 75 % |
| Longest gap | 0.11 s | ≤ 0.6 s |

A is a little under the pace target, the same as episode 11's A, which you picked. B meets it.

**Pitch "thin" flags** on a few lines (190–280 Hz) are your excited delivery on "six-storey", "Wait. Who still uses floppies" and "Their reason?". They're expressive, not a problem.

**Next:** pick A or B, and I'll start the storyboard (Stage 3).
