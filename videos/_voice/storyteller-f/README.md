# Storyteller F (audition): a deeper, punchier house narrator

**What it is:** our own synthetic voice, designed for a fast, punchy, confident delivery. It is NOT a clone of any real person or creator. The user asked to clone a real creator's voice; that was declined, and this was designed instead.

**How it's built:**
- Each candidate's timbre is a **blend of two of Kokoro's built-in synthetic voices** (Apache licence). The blend makes a new voice that is not any single preset and not a person.
- `mkref.py` writes a 9 s reference clip per candidate (`candidates/ref_f*.wav`).
- Chatterbox (MIT) is conditioned on that clip, exactly like Storyteller E. The punchy pace comes from the model's own delivery (cfg 0.4, exaggeration 0.8). The voice is never time-stretched or pitch-shifted.

| Candidate | Blend | Pitch | Pace (audition) |
|---|---|---|---|
| F1 | 60 % am_onyx + 40 % am_fenrir | ~118 Hz, deep | 3.2–4.1 words/s |
| F2 | 50 % am_michael + 50 % am_onyx | ~120 Hz, deep | 3.4–3.6 words/s |
| F3 | 60 % am_fenrir + 40 % am_eric | ~140 Hz, mid | 2.9–3.8 words/s |
| F4 | 50 % am_adam + 50 % am_onyx | ~114 Hz, deep | 3.2–4.4 words/s |

For comparison, Storyteller E reads at about 2.6 words/s at ~202 Hz.

**Audition:** `videos/hole-through-earth/voice/audition-storyteller-f.mp3`. One ding is played before F1, two before F2, and so on.

**Chosen: F3** (60 % am_fenrir + 40 % am_eric). The user picked it from the audition, and it was the only candidate that said every word right. Its reference clip is now `reference.wav`. Take settings: exaggeration 0.8 (plus the mood offsets in `cbx_voice3.py`), cfg 0.4, temperature 0.8, 5 seeds per line, picked with `adopt_steady.py`. First used on "What If You Fell Through the Earth?".

## Energy fix (the user: "lack of reactions, emotions, and not energetic... the start is not energetic")

The first F3 voice-over measured half of Storyteller E's punch: 4.3 dB of loudness contrast against 7–8 dB. Its opening line was among the flattest. The cause was the reference: Chatterbox copies the reference's delivery, and the Kokoro clip `candidates/ref_f3.wav` is a calm read (3.3 dB).

**The fix, now the standing recipe for any new voice:**
1. **Make an energetic reference** with `mkref_hype.py`: a reaction-filled line read at high exaggeration, conditioned on the calm timbre clip. With `energy.py`, keep the punchiest take whose pitch and tone still match F3. That take becomes `reference.wav`.
2. **Voice the lines** from that reference, with livelier spoken punctuation (the words stay the same) and lively moods only.
3. **`adopt_steady.py` now rejects flat takes:**
   - any narrator take needs at least 5.5 dB of punch and 6 st of range;
   - the opening line needs at least 6.5 dB and 8 st.

**Measure any clip or folder:** `python3 energy.py <wav or dir>`.
