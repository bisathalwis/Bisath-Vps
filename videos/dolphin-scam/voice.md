# Voice: This Dolphin Is Robbing Me (episode 26, Stage 2)

Your AI Studio take (Gemini TTS, Rasalgethi), 24 Dec 2026: `voice/aistudio-original.wav`, 47.34 s, untouched.
**Result:** `voice/full.mp3`, 49.1 s, -20.9 LUFS, peak -5.1 dBFS (raised to -16 LUFS in the final mix).
No pitch or speed change. Only silence was cut, story pauses set, one gain per line, 6-18 ms fades.

| Key | Raw | Cut | Removed | Gain | Starts | Line |
|---|---|---|---|---|---|---|
| n0 | 2.30 | 2.30 | 0.00 | -5.4 dB | 0.00 | This dolphin is robbing me. |
| n1 | 2.95 | 2.82 | 0.13 | -4.8 dB | 2.60 | The deal was simple. Bring me trash, get a fish. |
| n2 | 1.63 | 1.55 | 0.09 | -5.3 dB | 5.77 | She brings me paper. Fish. |
| n3 | 1.40 | 1.27 | 0.13 | -6.6 dB | 7.64 | More paper. Fish. |
| n4 | 2.57 | 2.57 | 0.00 | -1.4 dB | 9.36 | But nobody dropped any paper today. |
| n5 | 1.53 | 1.53 | 0.00 | -4.5 dB | 12.28 | So where is she getting it? |
| n6 | 3.23 | 3.22 | 0.01 | -6.8 dB | 14.26 | Oh. She has a secret pile. Under a rock. |
| n7 | 2.05 | 1.99 | 0.06 | -4.2 dB | 17.75 | And she tears off tiny pieces. |
| n8 | 1.75 | 1.74 | 0.01 | -5.8 dB | 20.09 | Small piece, same fish. |
| n9 | 3.21 | 3.04 | 0.17 | -5.2 dB | 22.23 | True story. Her name was Kelly. I'm just playing her trainer. |
| n10 | 4.80 | 4.53 | 0.27 | -4.0 dB | 26.02 | Then, in 2005, Hurricane Katrina tore her pool apart. |
| n11 | 2.20 | 2.20 | 0.00 | -5.5 dB | 30.95 | Eight dolphins, washed out to sea. |
| n12 | 2.64 | 2.64 | 0.00 | -4.9 dB | 33.60 | Twelve days later, her trainer blew his whistle. |
| n13 | 2.01 | 2.01 | 0.00 | -4.4 dB | 37.84 | And all eight came back to him. |
| n14 | 2.74 | 2.41 | 0.32 | -2.7 dB | 40.30 | So did she miss him? Or the fish? |
| n15 | 5.33 | 5.13 | 0.20 | -4.7 dB | 43.31 | Aww. She brought me a present. Wait. That's my script. |

## Checks
- **Words:** speech-to-text of the finished file matches the script: 113 of 113, nothing repeated or missing.
- **Joins:** no line shares sound with the next one, and every line now starts in silence (-47 dB or lower), so no first sound is softened.
- **Clicks:** the marks from the click finder are consonants (p, t, s) in the take itself. The biggest one is the "s" of "Small".
- **Pauses made longer for the story:** 0.75 s before the storm, and 1.6 s after "blew his whistle". The whistle itself goes there in the mix.
- **voice_qa.py flags, all kept on purpose:** n7 and n14 higher (surprised, asking), n10 and n15 slow (the storm, the joke), n14 has little break after "him?", n15 has a long pause before "Wait.". "8" for "eight" and "oh" for "aww" are spelling only.
- **Length:** 49 s, a little over our 35-45 s aim. The extra time is the silence after the whistle.
