# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your own ElevenLabs recording (`voice/elevenlabs-original.wav`, 59.9 s), used as recorded.

**Listen:** `voice/full.mp3` (46.0 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** all of it is cuts. Nothing is sped up, slowed down or pitch-shifted.
1. **Dead air cut: 59.9 s became 46.0 s.**
   - Pauses between lines went from about 0.6–1.2 s down to 0.1–0.25 s.
   - Pauses inside a line are capped at 0.24 s after a full stop or question mark, and 0.20 s elsewhere.
   - **The comic beats keep a little more room** (up to 0.26–0.34 s), so the jokes land:
     - "But hey... | more pizza"
     - "Dead. | Silent."
     - "a day... | zero."
     - "A baby lamb... | in a plastic bag"
     - "Record: | four weeks"
     - "thank you. | Because tomorrow..."
   - Only truly silent audio was removed, with tiny fades at every cut so there are no clicks.
2. **No lines dropped.** Every line pulls its weight, and the twist lands at 23.4 s (51 % in).
3. **Levels:** one volume level per line and a safety limiter. The final mix goes to −16 LUFS with peaks at or below −2 dBFS.

**Checks:**
- **Words:** every scripted word is there (checked with a second, bigger speech-to-text model).
  - Your whispered "zero" was too quiet for the first pass, so I found it on the audio itself (it's there, at 3.1 s into n3).
- **Gaps:** none over 0.14 s. The voice covers 97 % of the video.
- **Pace:** about 2.9 spoken words a second.
  - The pacing gate reads 2.76 against a 2.8 target, because it counts "360,000", "1975" and "90%" as one word each. Spoken, they're 9 words.
  - n1 ("But hey... more pizza for you, right?") is quick at 4.5 words a second. That's the smug delivery, and it works.
- **Energy:**

  | Line | Pitch | Range | Punch |
  |---|---|---|---|
  | n0 (opening) | **200 Hz** (highest of the take) | 9.2 st | 6.1 dB |
  | n4 (the lamb) | 171 Hz | 9.0 st | **7.3 dB** |
  | n5 (the twist) | 179 Hz | 9.3 st | 7.1 dB |
  | Median | 171 Hz | 9.0 st | 6.2 dB |

  - The opening is the most excited line by pitch, almost 3 semitones above the rest, so it doesn't sound flat.
  - But its loudness punch is 6.1 dB, under the 6.5 dB hook target, and the lamb and twist lines hit harder. That's because it's shouted evenly the whole way through, with no big peaks.
  - n1 (4.9 dB) and n9 (5.1 dB) are the softest lines. That suits them: one's smug, one's warm.

**Optional re-take of the opening only** (your call). It would make the start the clear peak, which is the house rule. I'd drop it in with the same edit, and nothing else changes.
```
[shouting] [excited] Every woman on Earth just... VANISHED! [gasps] Four BILLION people... [shouting] GONE! [dramatic] And humanity has ONE lifetime left!
```

| Key | Start (s) | Line |
|---|---|---|
| n0 |  0.00 | Every woman on Earth just vanished! Four billion people... gone. And humanity has one lifetime left. |
| n1 |  6.59 | But hey... more pizza for you, right? |
| n2 |  8.23 | Wrong. Hospitals just lost almost nine out of ten nurses. And the family group chat? Dead. Silent. |
| n3 | 14.34 | No more babies. 360,000 a day... zero. |
| n4 | 18.10 | Science's best backup plan? A baby lamb... in a plastic bag. Record: four weeks. |
| n5 | 23.42 | Impossible, right? But here's the twist: Iceland actually tried it. For one day. |
| n6 | 28.07 | October 1975. 90% of women just... stopped. No jobs, no cooking, no childcare. |
| n7 | 34.55 | Dads dragged their kids to work with sweets and crayons. Shops ran out of sausages. |
| n8 | 38.68 | The next year, Iceland passed an equal rights law. Then it elected the world's first woman president. |
| n9 | 43.61 | So text your mum thank you. Because tomorrow... |
