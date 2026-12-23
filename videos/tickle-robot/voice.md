# Voice: Tickled By My Own Hand (episode 24, Stage 2)

Your AI Studio take (Gemini TTS, Rasalgethi), 23 Dec 2026: `voice/aistudio-original.wav`, 43.69 s, untouched.
**Result:** `voice/full.mp3`, 44.74 s, -21.2 LUFS, peak -4.2 dBFS (raised to -16 LUFS in the final mix).
No pitch or speed change. Only silence was cut, a few story pauses set, one gain per line, 6-18 ms fades.

| Key | Raw | Cut | Removed | Gain | Starts | Line |
|---|---|---|---|---|---|---|
| n0 | 3.85 | 3.77 | 0.08 | -5.7 dB | 0.00 | I'm being tickled. By my own hand. |
| n1 | 3.73 | 3.46 | 0.27 | -6.9 dB | 3.97 | Which should be impossible. Try it. Tickle your palm. |
| n2 | 1.22 | 1.22 | -0.00 | -5.2 dB | 8.38 | Almost nothing, right? |
| n3 | 3.63 | 3.63 | -0.00 | -6.1 dB | 10.00 | Same skin. Same fingers. So who turned it down? |
| n4 | 2.19 | 2.19 | 0.00 | -5.3 dB | 14.03 | There's a guard at the back of your brain. |
| n5 | 2.23 | 2.23 | 0.00 | -7.4 dB | 16.42 | Every time you move, he gets a memo first. |
| n6 | 2.92 | 2.78 | 0.14 | -7.4 dB | 18.85 | "Relax. It's only us." And he turns it down. |
| n7 | 2.56 | 2.56 | 0.00 | -6.8 dB | 21.98 | So scientists built a robot to fool him. |
| n8 | 2.34 | 2.34 | 0.00 | -6.4 dB | 24.74 | You move one hand. It strokes the other. |
| n9 | 1.75 | 1.74 | 0.01 | -7.1 dB | 27.29 | Copy it instantly? Boring. |
| n10 | 2.68 | 2.68 | -0.00 | -3.5 dB | 29.23 | But copy it a fifth of a second late... |
| n11 | 3.30 | 3.25 | 0.05 | -7.4 dB | 32.41 | The memo doesn't match. And it tickles more. |
| n12 | 2.55 | 2.52 | 0.03 | -6.5 dB | 36.07 | So I built my own. With eight hands. |
| n13 | 1.54 | 1.54 | -0.00 | -2.5 dB | 38.93 | It does not have an off switch. |
| n14 | 2.77 | 2.77 | -0.00 | -5.8 dB | 40.77 | Quick, before it finds my feet: where are YOU ticklish? |

## Checks
- **Words:** speech-to-text of the finished file matches the script, all 117 words.
- **Joins:** the first cut put the end of "Boring." on the next line; the border was moved to the real silence and heard back clean.
- **Pause added:** 0.95 s after "Tickle your palm.", so viewers can try it.
- **voice_qa.py flags, all kept on purpose:** n0 slow (the pause after "tickled."), n1 high (excited), n13 fast; "5th" and "8" are only speech-to-text spelling.
