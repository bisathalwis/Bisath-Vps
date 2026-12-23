# Voice: Someone Is Cutting My Elevator Ropes (episode 25, Stage 2)

Your AI Studio take (Gemini TTS, Rasalgethi), 23 Dec 2026: `voice/aistudio-original.wav`, 44.06 s, untouched.
**Result:** `voice/full.mp3`, 44.49 s, -20.7 LUFS, peak -5.5 dBFS (raised to -16 LUFS in the final mix).
No pitch or speed change. Only silence was cut, story pauses set, one gain per line, 6-18 ms fades.

| Key | Raw | Cut | Removed | Gain | Starts | Line |
|---|---|---|---|---|---|---|
| n0 | 4.13 | 4.13 | 0.00 | -6.1 dB | 0.00 | Five ropes hold my elevator. One just snapped. |
| n1 | 2.36 | 2.36 | 0.00 | -7.9 dB | 4.43 | Relax. One rope could hold it all. |
| n2 | 2.04 | 1.76 | 0.28 | -5.2 dB | 7.29 | There goes two. And three. |
| n3 | 2.59 | 2.55 | 0.04 | -6.8 dB | 9.40 | That's not old age. That's an axe. |
| n4 | 3.02 | 3.02 | 0.00 | -8.4 dB | 12.55 | Four. Now one rope holds me. |
| n5 | 2.66 | 2.17 | 0.49 | -5.7 dB | 15.82 | So I drop? No. I go up. |
| n6 | 3.18 | 3.18 | 0.00 | -6.9 dB | 18.19 | See that weight? It's heavier than me and the elevator. |
| n7 | 1.29 | 1.28 | 0.01 | -5.6 dB | 21.72 | Then the last one goes. |
| n8 | 0.86 | 0.86 | 0.00 | -7.3 dB | 24.01 | Now I drop. |
| n9 | 2.57 | 2.56 | 0.01 | -6.3 dB | 25.22 | But a wheel up there feels me going too fast... |
| n10 | 2.09 | 2.09 | 0.00 | -7.1 dB | 27.91 | and steel jaws grab the rails. |
| n11 | 1.24 | 1.24 | 0.00 | -5.9 dB | 30.55 | I fell this far. |
| n12 | 0.80 | 0.80 | 0.00 | -7.8 dB | 32.24 | So who's up there? |
| n13 | 4.88 | 4.69 | 0.19 | -6.0 dB | 33.49 | In 1854, an inventor had his own rope cut. With him on it. |
| n14 | 2.60 | 2.52 | 0.08 | -6.5 dB | 38.58 | He wasn't trying to kill me. He was selling it. |
| n15 | 2.21 | 1.79 | 0.42 | -3.8 dB | 41.50 | So... stairs, or elevator? |

## Checks
- **Words:** speech-to-text of the finished file matches the script: 109 of 109, nothing repeated or missing.
- **One line changed to match the take:** it says "So I drop? No. I go up." (the script had "I'd"). A small tag, "IF THE BRAKE SLIPS", keeps the fact right.
- **Cuts:** no audible click at any join (the only mark found is a -56 dB blip in the pause after "drop?").
- **Pauses made longer for the story:** 1.0 s of silence before "Now I drop", and room before each rope snap.
- **voice_qa.py flags, all kept on purpose:** n0 and n4 slow (the pauses are for the snaps), n2 "two / and three" close together, n12 higher (it sounds scared). "it off" in n1 was a mishearing; the larger model hears "it all".
