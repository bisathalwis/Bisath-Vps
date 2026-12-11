# What If I Cloned Myself to Do My Homework? Voice-over (Stage 2)

**Source:** your AI Studio recording (Gemini TTS, voice Rasalgethi), `voice/aistudio-original.wav`, 54.1 s, 24 kHz mono.
**Result:** `voice/full.mp3`, **42.0 s**, the 16 script lines in order. Speed and pitch unchanged (house rule).

**What I did:**
- Cut the dead air between lines and trimmed long silences inside lines, only where the audio is truly silent. Each cut has short fades, so there are no clicks.
- Kept the comic pauses:
  - your laugh after "homework" before "Genius.";
  - the long beat in "My clone is... a baby." (0.5 s);
  - the beat before the quiet "...Genius." (0.4 s);
  - the pause after "Still genius." before "So, round two..." (a small breath in it was trimmed).
- Kept your sigh ("Ah") before "Nope." in the audio. It isn't in the captions.
- Levelled each line to the same loudness. The hook and "My clone is... a baby." sit a little louder.

**Speech-to-text fixes (captions only, the audio is untouched):** the transcriber bunched or mistimed a few words, so I read their times off the audio level: "Sheep did", "My clone is... a baby", "nope", "memories aren't", "And baby", and the "Genius." after "homework". Your laugh ("ha ha") and sigh ("Ah") aren't captioned.

**Check (`build/voice_qa.py`):** every word is heard correctly in all 16 lines.
- **Pitch:** this take is pitched higher than your usual one (median about 230 Hz, against about 170 Hz on episode 13). It sounds like a more excited delivery. The check calls that "thin", but I never pitch-shift your voice, so it stays as recorded.
- **"...Genius." (n10):** you said it very quietly, almost breathy, so it's raised 5 dB to match the other lines.
- **"Fine. I'll just teach it..."** runs straight on with no gap in the recording. I left it natural rather than inserting silence.

| Line | Starts at (s) | Text |
|---|---|---|
| n0 | 0.00 | I'm cloning myself to do my homework. Genius. |
| n1 | 4.45 | Two of me. Half the work. Simple maths. |
| n2 | 7.23 | Sheep did it in 1996. Easy. |
| n3 | 9.49 | Pod's ready. Ding! |
| n4 | 11.15 | My clone is... a baby. |
| n5 | 14.20 | Because clones start as embryos. Nine months, then a baby. |
| n6 | 18.61 | So my clone is always younger than me. |
| n7 | 20.97 | Fine. I'll just teach it my maths. |
| n8 | 22.81 | Nope. Memories aren't in DNA. |
| n9 | 25.80 | And baby me eats the homework. |
| n10 | 28.92 | ...Genius. |
| n11 | 29.68 | Twist: a clone doesn't even look exactly like you. |
| n12 | 33.03 | The first cloned cat had a different coat. |
| n13 | 34.97 | Even its fingerprints would be different. |
| n14 | 36.71 | So a clone isn't a copy. It's a twin, born late. |
| n15 | 39.71 | Still genius. So, round two... |
