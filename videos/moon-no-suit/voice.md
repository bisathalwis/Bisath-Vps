# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your own ElevenLabs recording (`voice/elevenlabs-original.wav`, 67.1 s), used as recorded.

**Listen:** `voice/full.mp3` (52.1 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** cuts and volume only. Nothing is sped up, slowed down or pitch-shifted.

1. **Dead air cut: 67.1 s became 52.1 s.**
   - Pauses between lines went from about 0.9–1.4 s down to 0.10–0.16 s.
   - Pauses inside a line are capped at 0.24 s after a full stop or question mark, and 0.20 s elsewhere.
   - **The dramatic beats keep more room** (0.24–0.34 s), so they land:
     - "boils... | then freezes"
     - "But your blood? | It won't boil"
     - "At night? | Minus a hundred and thirty"
     - "The real problem? | No air"
     - "His last memory? | The spit on his tongue... | bubbling"
     - "before you step outside... | check your suit. | Because..."
   - **The countdown stays slow on purpose:** "Five... | ten... | fifteen. | Lights out." keeps 0.45–0.55 s between the numbers, as the script asks.
   - Only truly silent audio was removed, with 6 ms fades at every cut so there are no clicks.
2. **No lines dropped.** The twist ("And we know, because it happened...") starts at 34.5 s, 66 % in.
3. **Levels:** one volume level per line and a safety limiter.
   - **The opening line sits 1.5 dB louder than the rest**, so the hook is the loudest moment.
   - The final mix goes to −16 LUFS with peaks at or below −2 dBFS.
4. **Caption timing:** speech-to-text bunched "then freezes", "minus a hundred and thirty" and "No air" onto single instants. I read their real times off the audio, so the word-by-word captions stay in sync.
5. **A clipped word, caught and fixed:** speech-to-text ended "thirty" too early, so the first cut lost the end of "minus a hundred and thirty". The cutter now waits for real silence before ending a line, and the check hears all of it.

**Checks:**
- **Words:** every scripted word is there, all 143. Speech-to-text writes "one", "five" and "fifteen" as digits, which is fine.
- **Gaps:** the longest is 0.16 s. The voice covers 97 % of the video, and the first word is at 0.00 s.
- **Pace:** about 2.8 spoken words a second.
- **Two pace flags, both fine:**
  - **n3** reads slow (2.0 w/s) because "130" counts as one word but you say four ("a hundred and thirty"), plus the "At night? | Minus..." beat.
  - **n10** reads fast (4.6 w/s). "They pumped the air back in. He was fine." is quick and relieved in your take. I kept the full natural pause after "in." (0.36 s) and can't slow it any further without stretching your voice.
- **Energy:**

  | Line | Pitch | Range | Move | Punch |
  |---|---|---|---|---|
  | n0 (opening) | 159 Hz | 10.4 st | **0.48** | 5.0 dB |
  | n6 ("The real problem? No air.") | **213 Hz** | **15.1 st** | 0.30 | **8.1 dB** |
  | n5 ("Rule one: breathe out") | 149 Hz | 10.3 st | 0.43 | 8.0 dB |
  | n11 (loop line) | 195 Hz | 8.0 st | 0.39 | 7.9 dB |
  | n7 (countdown) | 167 Hz | 5.8 st | 0.37 | 4.6 dB |
  | Median | 168 Hz | 10.3 st | 0.42 | 6.4 dB |

  - The opening has lots of movement (0.48, the joint highest) and a normal range, but its punch (5.0 dB) is below the median. To keep the start the most energetic part, I raised its volume 1.5 dB above every other line.
  - n7 is flat on purpose: it's the slow, fading countdown.

**Optional re-take of n0 only** (your call). If you'd like an even punchier hook, generate this one line again. I'd drop it in with the same edit, and nothing else changes:
```
[shouting] [excited] You just stepped onto the MOON... with NO spacesuit! [gasps] You've got FIFTEEN SECONDS!
```

| Key | Start (s) | Line |
|---|---|---|
| n0 |  0.00 | You just stepped onto the Moon... with no spacesuit! You've got 15 seconds! |
| n1 |  5.24 | So what gets you first? |
| n2 |  6.53 | Your coffee boils... then freezes. But your blood? It won't boil. Your body keeps it under pressure. |
| n3 | 12.76 | The ground? Hotter than boiling water. At night? Minus 130. |
| n4 | 17.85 | But you won't freeze either. Space is empty, so heat leaks out slowly. |
| n5 | 22.31 | Rule one: breathe out. Hold your breath, and your lungs could tear. |
| n6 | 26.03 | The real problem? No air. The vacuum pulls the oxygen right out of your blood. |
| n7 | 30.74 | Five... ten... fifteen. Lights out. |
| n8 | 34.48 | And we know, because it happened. In the 60s, a NASA spacesuit sprang a leak... inside a vacuum chamber. |
| n9 | 40.78 | The tester stayed awake about 15 seconds. His last memory? The spit on his tongue... bubbling. |
| n10 | 46.34 | They pumped the air back in. He was fine. |
| n11 | 48.45 | So before you step outside... check your suit. Because... |

**Length note:** at 52.1 s this runs about 5 s longer than episodes 4 and 5, because your read is a calm 2.8 words a second, with a slow countdown. It's well under 60 s. If you'd rather be nearer 47 s, I can tighten the in-line pauses further (about −1.5 s) or drop n4 ("But you won't freeze either...", −4.5 s). Just say so.
