# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your ElevenLabs recording from 11:31 PM (`voice/elevenlabs-original.wav`, 62.1 s), used as recorded.

**Listen:** there are two versions, as in episodes 10–13. Pick one.

| Version | File | Length | What's done |
|---|---|---|---|
| **A: natural speed** (the house rule; recommended) | `voice/full.mp3` | **46.0 s** | Silence trimmed and two extra bits cut out. Every line at the speed you recorded it. Inside the 40–50 s target. |
| **B: even speed** | `voice/full-even-speed.mp3` | **44.3 s** | As A, plus the same gentle WSOLA speed change as episodes 10–13 (at most ×1.20 faster or ×0.92 slower per line). The slow hook and the slow ending get a little faster, and the quickest lines a little slower. |

## Two extra bits, cut out

| Where | What it was | Fixed |
|---|---|---|
| before n0 "I'm not flying..." | a laugh, "Haha", and the breath after it | Cut, so the video starts right on "I'm" |
| before n3 "No security line" | an ad-lib, "Smooth sailing," (not in the script) | Cut with its pause, so the line reads as written |

Each sat in a pause, so it came out cleanly, with a 6 ms fade at each cut. The joined track was re-checked with speech-to-text: every script word is there, and neither extra bit is heard. No expression tag was read aloud.

**If you liked "Smooth sailing",** I can put it back. It adds about 0.8 s.

## What I did to the recording (both versions)

**Pitch is never changed.**

1. **Dead air cut: 62.1 s down to 46.0 s.**
   - Pauses between lines went from about 1–1.5 s down to 0.06–0.10 s.
   - Pauses inside a line are capped at 0.24 s after a full stop and 0.20 s elsewhere.
   - **The comic beats keep more room (0.22–0.40 s) so they land:**
     - "mailing myself. | Genius."
     - "seventy pounds. | I'm... | not." (the longest, 0.40 s)
     - "chutes... | and nobody reads"
     - "Two to five days. | In a box."
     - "mailable things. | I checked."
     - "Wait. | Has anyone..."
     - "Plot twist: | yes."
     - "to Grandma. | Fifteen cents."
     - "Still genius. | So, Grandma's..."
   - Only truly silent audio (or a marked breath) was removed, with 6 ms fades at every cut so there are no clicks.
2. **No lines cut:** all 15 lines are in.
3. **Levels:** one volume level per line (the hook 1.5 dB louder) and a safety limiter. The final mix goes to −16 LUFS with peaks at or below −2 dBFS.
4. **Caption timing:** word times come from speech-to-text. Four spots where it bunched two words onto one instant are read off the audio instead: "Problem one", "Problem three", "And people" and "Parents mailed".

## Checks, and two things to listen for

| Check | Result |
|---|---|
| Every script word heard, in order | ✔ 124 words. "1913" and "70" are heard as numbers and captioned as in the script. |
| Extra sounds | ✔ The laugh and "Smooth sailing" are gone. |
| Energy (median punch, house target about 6–8 dB) | ✔ 6.6 dB median, with a pitch range of 11 semitones |
| **The hook** (target at least 6.5 dB of punch) | ⚠ **5.2 dB, and slow:** "I'm not flying to Grandma's" is drawn out, so the hook takes 5.1 s. It still works, because it's confident and clear. A punchier, quicker take of just line 1 would help the first second most. Version B speeds it up a little. |
| "mailable" in "the list of mailable things" (about 27–28 s) | ⚠ Speech-to-text heard "malable" twice. Please listen: if it sounds like "MAL-able" rather than "MAIL-able", regenerate just that line. |
| "Then the post office banned it." | Delivered very flat (3.4 semitones), which suits the `<flatly>` tag. |

**My pick:** A, as recorded. Optionally, regenerate just line 1 with more punch, and line 9 if "mailable" sounds off. Every other line is good.
