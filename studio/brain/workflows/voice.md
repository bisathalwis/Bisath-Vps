---
description: Stage 2 — turn the creator's Google AI Studio recording into cleaned, timed lines (never synthesise, stretch or pitch-shift), then STOP
---

# /voice: the creator's take to timed voice lines

**Hard rules:**
- Never use TTS.
- Never time-stretch or pitch-shift.
- Only cut silence, trim, set one gain per line, add a −1 dBFS safety limiter, and fade 6–10 ms at splices.

1. **Save the take** as `videos/<slug>/voice/elevenlabs-original.wav`.
   - If it's an MP3, convert it to WAV with `ffmpeg -i in.mp3 -ar 48000 -ac 1 out.wav`. That doesn't stretch anything.
2. **Transcribe it:**
   ```
   cd videos/<slug>/build
   python ../../../tools/transcribe.py .
   ```
   This prints each word with its time and writes `audio/vo/whisper_words.json`.
3. **Edit `split_voice.py`:**
   - `LINES`: the script text per key;
   - `STARTS`: the time of each line's first word in the take, from the transcript;
   - `BEAT`: the gaps between lines (0.06–0.16 s);
   - `DROP`: any line you cut for pace.
4. **Edit `lines.src.json`** with the same texts, and **edit `aliases.json`** for spelling the speech-to-text hears differently.
5. **Cut and check:**
   ```
   python split_voice.py
   python voice_qa.py
   python ../../../tools/energy.py audio/vo
   python ../../../tools/retention_check.py .
   ```
   - **WORDS:** every scripted word is heard. A mishearing of a homophone ("brake" heard as "break") is fine; say so.
   - **Energy:**
     - The opening line `n0` should have the highest punch, at least 6.5 dB, and a range of at least 8 st.
     - Other lines should have at least 5.5 dB and at least 6 st.
     - If the opening is weaker than a later line, **tell the creator** with the numbers. Suggest a re-take of just that line (which tag to add, which word to hit), and let them decide.
   - **Retention:**
     - first word at 0.0 s;
     - gaps of 0.6 s or less;
     - tail of 0.3 s or less;
     - voice coverage of at least 75 %.
   - **Clips:** 0 clipped samples.
6. **"Edit as you want, like cuts":** you may tighten pauses further and drop a weak or side-fact line to help engagement. Always say what you cut, and how to undo it (`DROP`).
7. **Listen to the numbers:**
   - the total duration should be 40–50 s;
   - each line's pace should be 2.6–3.8 words a second.
8. **Write `voice.md`.** Model it on episode 21's. It covers:
   - what was cut (before and after durations);
   - which lines were dropped and why;
   - the checks, with numbers;
   - optional re-takes.
9. **Update the records.**
   - `STAGES.md`: Stage 2 is "Waiting for your approval".
   - Update `docs/STATUS.md`.
   - Commit.
10. **Reply** with:
    - the path to `voice/full.mp3`, so they can listen;
    - the cut summary;
    - the energy table.

    Then **STOP**.
