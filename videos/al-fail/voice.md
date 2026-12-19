# What If I Failed My A/L Exam? Voice (Stage 2)

**Source:** your Google AI Studio take (Gemini TTS, voice Rasalgethi), `voice/aistudio-original.wav` (52.2 s, 24 kHz mono).
**Result:** `voice/full.mp3`, **49.5 s**, with every word of the script, in order. The video loops after it.

**What I did:**
- Cut each line from the take using speech-to-text word times, and trimmed it to its speech.
- Shortened only long silent gaps inside a line: at most 0.28 s after a full stop and 0.20 s elsewhere.
- Comic pauses keep more room:
  - 0.70 s before "Slowly.";
  - 0.45 s after "…exam.";
  - 0.40 s before "Before me." and after "Thaththa says nothing.".
- Spaced the lines with a 0.2 s beat, with longer beats where the joke needs to land:
  - 0.55 s before "That's worse.", "The dog got my room." and "She still threw the other slipper.";
  - 0.6 s before the twist.
- Speed and pitch are unchanged: every line plays at ×1.00. There's one gain per line (+1 dB on the hook), 6–18 ms fades at every join and a light de-click.

**Checks:**
- **Transcript diff:** every script word was heard, in order, with no repeated, extra or missing words. The only differences are spellings: "doghouse" for "dog house", and "270,000" for "two hundred seventy thousand".
- **Clicks:** 38 flagged in the cleaned voice and 38 in your original take, at matching places. These are your voice's own sharp consonants, not splices.

**One change from the script:** you said "**Advanced Level**" instead of "A/L" in the first line. It sounds natural, so I kept it, and the captions will show "ADVANCED LEVEL". The title can still say "A/L".

| Key | Starts at (s) | Length (s) | Line |
|---|---|---|---|
| n0 | 0.00 | 4.50 | I just failed my Advanced Level exam. And Amma just found out. |
| n1 | 4.71 | 1.58 | Her slipper can turn corners. |
| n2 | 6.49 | 4.77 | Thaththa says nothing. He just folds the newspaper. Slowly. |
| n3 | 11.81 | 0.65 | That's worse. |
| n4 | 12.65 | 3.75 | Ten minutes later, the aunty next door knows. Before me. |
| n5 | 16.60 | 3.48 | "Her son got three A's." He also got a car, apparently. |
| n6 | 20.28 | 3.06 | Then I'm banished. I live in the dog house now. |
| n7 | 23.88 | 1.00 | The dog got my room. |
| n8 | 25.49 | 0.83 | But here's the twist. |
| n9 | 26.72 | 4.48 | In the 2023 exam, almost two hundred seventy thousand students sat it. |
| n10 | 31.40 | 3.98 | Around ninety-six thousand didn't qualify for university. That's one in three. |
| n11 | 35.57 | 3.84 | And even when you pass, only about one in four gets a state university seat. |
| n12 | 39.61 | 4.38 | So most people don't get in anyway. And you can sit it again. Up to three times. |
| n13 | 44.20 | 0.92 | Amma heard that too. |
| n14 | 45.67 | 1.38 | She still threw the other slipper. |
| n15 | 47.25 | 1.02 | What would your Amma do? |
