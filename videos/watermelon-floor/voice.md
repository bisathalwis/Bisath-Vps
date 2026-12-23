# Voice: I Dropped My Watermelon (episode 23, Stage 2)

Your AI Studio take (Gemini TTS, Rasalgethi), 23 Dec 2026: `voice/aistudio-original.wav`, 48.41 s, untouched.
**Result:** `voice/full.mp3`, 49.23 s, -21.0 LUFS, peak -2.5 dBFS (raised to -16 LUFS in the final mix).
No pitch or speed change. Only silence was cut, a few story pauses set, one gain per line, 6-18 ms fades.

| Key | Raw | Cut | Removed | Gain | Starts | Line |
|---|---|---|---|---|---|---|
| n0 | 3.52 | 3.51 | 0.01 | -4.3 dB | 0.00 | I dropped my watermelon. Five-second rule, right? |
| n1 | 4.34 | 4.34 | 0.00 | -2.8 dB | 3.91 | Wrong. Germs can climb on in under one second. |
| n2 | 2.82 | 2.82 | 0.00 | -3.1 dB | 8.45 | And wet food is the worst kind of drop. |
| n3 | 2.84 | 2.69 | 0.15 | -0.7 dB | 11.47 | This is Gary. Gary wants to make me sick. |
| n4 | 3.31 | 3.31 | 0.00 | -2.2 dB | 14.36 | First, my spit. It pops his friends like balloons. |
| n5 | 3.40 | 3.38 | 0.02 | -3.2 dB | 17.87 | Then, a pool of acid. Almost nobody gets out. |
| n6 | 0.96 | 0.96 | 0.00 | +3.2 dB | 21.70 | Gary gets out. |
| n7 | 3.88 | 3.68 | 0.20 | -3.0 dB | 22.86 | Now my gut. Warm, dark, full of food. Perfect. |
| n8 | 1.98 | 1.98 | 0.00 | +1.1 dB | 26.94 | But every seat is taken. |
| n9 | 3.63 | 3.63 | 0.00 | -3.4 dB | 29.12 | Trillions of germs already live here. And they don't share. |
| n10 | 2.34 | 2.34 | 0.00 | -3.6 dB | 32.95 | They eat his food. They even poison him. |
| n11 | 2.68 | 2.65 | 0.03 | -1.9 dB | 35.59 | So Gary leaves. The way everything leaves. |
| n12 | 3.30 | 3.27 | 0.03 | -4.7 dB | 38.74 | I was saved from a germ... by germs. |
| n13 | 2.12 | 2.12 | 0.00 | +1.4 dB | 42.41 | But some days, Gary finds a seat. |
| n14 | 3.10 | 3.10 | 0.00 | -3.3 dB | 44.93 | So be honest. How many seconds is YOUR rule? |

## Checks
- **Words:** speech-to-text of the finished file matches the script. The take says "worst kind **of** drop" where the script said "to"; it still makes sense, so the script and caption now say "of".
- **Clicks:** none found; the sharpest sounds are "s" sounds already in the take.
- **voice_qa.py flags, all kept on purpose:** n1 slow (the pause after "Wrong."), n6 flat (the whisper), n12 no long pause at the "...".
