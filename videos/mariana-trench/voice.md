# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your own ElevenLabs recording (`voice/elevenlabs-original.wav`, 66.4 s), used as recorded.

**Listen:** `voice/full.mp3` (47.4 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** cuts and volume only. Nothing is sped up, slowed down or pitch-shifted.

1. **Dead air cut: 66.4 s became 47.4 s.**
   - Pauses between lines went from about 1.0–1.6 s down to 0.10–0.16 s.
   - Pauses inside a line are capped at 0.24 s after a full stop or question mark, and 0.20 s elsewhere.
   - **The dramatic beats keep more room** (0.24–0.34 s), so they land:
     - "...of the ocean... | in a glass bubble!"
     - "Your red mug? | Grey."
     - "The only lights? | Glowing animals."
     - "squeezes it... | smaller... | and smaller."
     - "Mount Everest... | and there's still two kilometres to go!"
     - "heard a BANG about now. | A window cracked!"
     - "The bottom! | A thousand times..."
     - "film down here? | Not a monster..."
     - "all the way down... | right where you're heading!"
   - **The punchline gets its silence:** a 0.45 s beat before "A plastic bag.", as the script asks.
   - Only truly silent audio was removed, with 6 ms fades at every cut so there are no clicks.
2. **No lines dropped.** The twist ("And what did scientists film down here?") starts at 39.8 s, 84 % of the way in, and "A plastic bag." lands at 42.9 s.
3. **Levels:** one volume level per line and a safety limiter.
   - **The opening line sits 1.5 dB louder than the rest**, so the hook is the loudest moment.
   - The final mix goes to −16 LUFS with peaks at or below −2 dBFS.
4. **Caption timing:** taken from the larger speech-to-text model, which places each word more accurately than the small one.

**Checks:**
- **Words:** every scripted word is there, all 134 (138 in the script, counting "8,400" and "1960" as one word each).
  - A second, larger speech-to-text pass confirms "passed" and "what did scientists". The quick checker misheard them as "pass" and "would it".
  - The other flags are only how numbers are written: "8,400" is split into "8" and "400", and "A thousand" is written as "1000".
- **Retention gate:**

  | Check | Result | Target |
  |---|---|---|
  | First word | 0.00 s | ≤ 0.1 s |
  | Pace | 2.83 words a second | ≥ 2.8 |
  | Voice coverage | 96 % | ≥ 75 % |
  | Longest gap | 0.45 s (the beat before "A plastic bag.") | ≤ 0.6 s |
  | Tail after the last word | 0.20 s | ≤ 0.3 s |

  All five pass.
- **Pace flags, all fine:** n3, n4 and n5 read slow (about 2.1 words a second) because they're the spooky lines: "total darkness", "smaller... and smaller", "nobody's ever seen a fish". The slow pace is your delivery, and I can't speed it up without stretching your voice.
- **Energy:**

  | Line | Pitch | Range | Move | Punch |
  |---|---|---|---|---|
  | n0 (opening) | 167 Hz | 10.5 st | 0.27 | 6.1 dB |
  | n1 ("So what's waiting down there?") | 154 Hz | **12.6 st** | **0.67** | **8.2 dB** |
  | n7 (the BANG) | 170 Hz | 6.4 st | 0.35 | 7.3 dB |
  | n11 (loop line) | 132 Hz | 11.5 st | 0.11 | 7.4 dB |
  | Median | 157 Hz | 10.5 st | 0.35 | 6.5 dB |

  - The opening has a good pitch and range, but its punch (6.1 dB) and movement (0.27) are just under the median. To keep the start the most energetic part, I raised its volume 1.5 dB above every other line.
  - n10 ("A plastic bag.") is flat on purpose: it's the disappointed punchline.

**Optional re-take of n0 only** (your call). If you'd like an even punchier hook, generate this one line again. I'd drop it in with the same edit, and nothing else changes:
```
[shouting] [excited] You're sinking ELEVEN KILOMETRES to the bottom of the ocean... [gasps] in a GLASS BUBBLE!
```

| Key | Start (s) | Line |
|---|---|---|
| n0 |  0.00 | You're sinking 11 kilometres to the bottom of the ocean... in a glass bubble! |
| n1 |  4.83 | So what's waiting down there? |
| n2 |  6.34 | A hundred metres down, red light is gone. Your red mug? Grey. |
| n3 | 10.26 | A thousand metres: total darkness. The only lights? Glowing animals. |
| n4 | 15.05 | That foam cup tied outside? The pressure squeezes it... smaller... and smaller. |
| n5 | 20.66 | Past 8,400 metres, nobody's ever seen a fish. |
| n6 | 24.64 | You just passed the height of Mount Everest... and there's still two kilometres to go! |
| n7 | 28.79 | The first crew down here, in 1960, heard a BANG about now. A window cracked! They kept going! |
| n8 | 34.73 | The bottom! A thousand times the pressure up top. Like a car on your thumbnail. |
| n9 | 39.80 | And what did scientists film down here? Not a monster... |
| n10 | 42.89 | A plastic bag. |
| n11 | 44.17 | Our trash made it all the way down... right where you're heading! |

The video ends at 47.4 s and loops straight back into n0.
