# They Laughed at His Rocket: Voice-over (Stage 2)

**Source:** your AI Studio recording (Gemini TTS, voice Rasalgethi), `voice/aistudio-original.wav`, 76.5 s, 24 kHz mono.
**Result:** `voice/full.mp3`, **63.5 s**, all 16 script lines in order. Speed and pitch unchanged (house rule).

**What I did ("edit as you want, sometimes it needs spaces"):**
- **Cut dead air:** long silences between and inside lines, only where the audio is truly silent, with 6 ms fades so there are no clicks. 76.5 s became 63.5 s.
- **Trimmed two breaths** inside pauses ("air. | Let go…" and "desert. | His rockets…").
- **Kept the story beats with longer spaces:**
  - 0.26 s before "But you see," (the turn of the story);
  - the 0.4 s beat in "two and a half seconds… into a cabbage patch";
  - the beat between "higher." and "And higher.";
  - the beat before "It regretted the error.";
  - 0.30 s before the payoff "In July 1969…";
  - **0.55 s of silence before "Forty-nine years late."** (the biggest laugh; the longest gap allowed);
  - 0.36 s before the closing question.
- **Levelled each line to the same loudness.** The hook (+1.5 dB) and "Banned! Told you!" (+1 dB) sit a little louder.

**Nothing dropped.** Every scripted line is kept.

**Checks:**
- **Words (`voice_qa.py`):** every word is heard. Speech-to-text heard "Banned!" as "band" (a near-homophone; the audio is fine) and wrote "49" for "Forty-nine" (the same word).
- **Retention:** first word at 0.00 s, longest gap 0.55 s, tail 0.20 s, voice covers 94.7 % of the runtime, 0 clipped samples.
- **Pace:** 63.5 s, inside the new 56–65 s range. The payoff line "In July 1969…" is slow and deliberate (2.0 words/s), and the closing question is quick (5.3 words/s). Both are left natural.
- **Pitch:** "...cabbage patch" and "Banned! Told you!" are pitched higher (about 210–220 Hz), as excited reads. Never pitch-shifted.

**Energy (`energy.py`):**

| Line | Punch (dB) | Range (st) | Note |
|---|---|---|---|
| n0 hook | 7.9 | 12.4 | Passes (≥ 6.5 dB, ≥ 8 st) |
| n1 "No air?…" | 9.2 | 12.0 | Punchier than the hook (the mocker) |
| n11 "higher. And higher." | 9.7 | 13.3 | The punchiest line |
| n12 "In July 1969…" | 5.0 | 4.4 | Flat for the payoff |
| Median | 7.5 | 11.7 | |

**Optional re-takes (only if you want them; it works as it is):**
- **n12, "In July 1969, a giant rocket carried astronauts toward the Moon."** It's the payoff, but it's read flat (4.4 st). A re-take with `<excited>` and a lift on "giant" and "Moon" would give it more lift-off.
- **n0, the hook.** It passes, but two later lines are punchier. A re-take hitting "no air at all" harder would make the first second stronger.

| Line | Starts at (s) | Text |
|---|---|---|
| n0 | 0.00 | A professor said his rocket could fly where there's no air at all. |
| n1 | 5.18 | One man laughed loudest. "No air? Then what does it push on?" |
| n2 | 9.62 | A big newspaper agreed: he lacked knowledge "ladled out daily in high schools." |
| n3 | 15.75 | But you see, rockets don't push on air. Let go of a balloon: air rushes out one way, the balloon shoots the other. |
| n4 | 22.89 | A rocket does that with fire. No air needed. |
| n5 | 26.50 | In 1926, he launched the first liquid fuel rocket. |
| n6 | 30.48 | It flew two and a half seconds... into a cabbage patch. |
| n7 | 33.72 | "A cabbage rocket!" The man laughed even harder. |
| n8 | 36.76 | Three years later: a louder rocket. The neighbours called the police. |
| n9 | 40.22 | Then the state banned his tests. |
| n10 | 42.16 | "Banned! Told you!" |
| n11 | 43.73 | So he moved to the desert. His rockets climbed higher. And higher. |
| n12 | 47.94 | In July 1969, a giant rocket carried astronauts toward the Moon. |
| n13 | 53.55 | The next day, that newspaper printed a correction: rockets do work without air. It regretted the error. |
| n14 | 60.39 | Forty-nine years late. |
| n15 | 62.02 | Would you have laughed at him too? |
