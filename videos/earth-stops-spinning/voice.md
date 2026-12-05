# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your own ElevenLabs recording (`voice/elevenlabs-original.wav`, 57.3 s), used as recorded.

**Listen:** `voice/full.mp3` (43.4 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** you asked for cuts to get more engagement. All of them are cuts; nothing is sped up, slowed down or pitch-shifted.
1. **Dead air cut: 57.3 s became 47.9 s.**
   - Pauses between lines went from 0.5–1.0 s to about 0.15–0.25 s.
   - Pauses inside a line are capped at:
     - 0.24 s after a full stop or question mark;
     - 0.20 s after a comma;
     - 0.15 s in the list "you, cars, even the oceans", so it rattles off.
   - Only truly silent audio was removed, with tiny fades at every cut so there are no clicks.
2. **One line cut: 47.9 s became 43.4 s.**
   - n7, "And every year, the Moon drifts 3.8 centimetres further away", is gone.
   - It's a side fact that came after the twist had already paid off, and it held up the ending.
   - n6 (the fossil clam) now runs straight into "It'll never stop completely. But if it did...", which loops back into the hook.
   - It's still in your recording. If you want it back, say so and it's a one-line change (`DROP` in `build/split_voice.py`).
3. **Levels:** one volume level per line and a safety limiter. The final mix goes to −16 LUFS with peaks at or below −2 dBFS.

**Checks:**
- **Words:** every scripted word is there.
  - In n5, speech-to-text hears "brake" as "break". It's the same sound; the captions show "brake".
- **Pace:** 2.6–3.7 words a second.
  - n0 (2.7) and n2 (2.6) are the slowest, because "kilometres" and the list are drawn out.
- **Energy (punch):**
  - n0, the opening: 5.5 dB;
  - n1: 5.7 dB;
  - n2: 6.6 dB;
  - n3: 6.9 dB;
  - n4: 6.5 dB;
  - n5: 4.6 dB;
  - n6: 5.5 dB;
  - n8: 6.1 dB.
  - The median is 5.9 dB.
  - n0 has the widest pitch swing of the whole take (14.0 semitones), so it doesn't sound flat. But its loudness punch is below the 6.5 dB hook target, and n3 (the tornado) hits harder.
  - n5 ("The Earth is slowing down for real") is the calmest line.

**Optional re-takes** (your call). They'd make the start the clear peak, which is the house rule. I'd drop them in with the same edit and nothing else changes.

n0 (opening), in Eleven v3:
```
[shouting] [excited] STOP the Earth for ONE second... and you'd fly east at over sixteen hundred kilometres an hour! [excited] Faster than SOUND! [playfully] But you're standing still... right?
```
n5, in Eleven v3:
```
[excited] The Earth IS slowing down. For REAL! [curious] The Moon tugs on our oceans... like a brake!
```

| Key | Start (s) | Line |
|---|---|---|
| n0 |  0.00 | Stop the Earth for one second, and you'd fly east at over 1,600 kilometres an hour. Faster than sound! But you're standing still... right? |
| n1 |  8.88 | Wrong. The ground under you is already spinning that fast. You just can't feel it, because you're spinning too. |
| n2 | 14.66 | Stop the planet, and everything not bolted down keeps going: you, cars, even the oceans. |
| n3 | 20.48 | The air keeps going too: winds three times faster than the strongest tornado ever measured. |
| n4 | 25.72 | Could that really happen? No. But here's the twist. |
| n5 | 28.58 | The Earth is slowing down for real. The Moon tugs on our oceans like a brake. |
| n6 | 33.09 | 70 million years ago, a day lasted just 23 and a half hours. We know because a fossil clam grew a new layer every day. |
| n8 | 40.98 | It'll never stop completely. But if it did... |

**Length: 43.4 s.** That's within the series' 40–50 s target, and the twist arrives at 25.7 s, about 60 % of the way in.

**Next:** the Stage 3 storyboard, timed to this voice. I'll use more camera moves to keep it fast, with every join still hidden in a flash or a whip, as in the house style.
