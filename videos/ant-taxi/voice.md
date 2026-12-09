# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your second ElevenLabs recording (3:08 PM, `voice/elevenlabs-original.wav`, 56.8 s), used as recorded. You sent it in place of the 3:06 PM take.

**Listen:** `voice/full.mp3` (40.9 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** silence cuts, volume, and, at your request ("Keep a consistent speed. Edit line by line"), **one steady speaking speed for every line**. The pitch is never changed.

0. **Even speed, line by line** (`split_voice.py`: `RATE`, `FMIN`, `FMAX`, `FCAP`):
   - I measured each line's speaking rate in syllables per second of actual speech (pauses of 0.15 s or more don't count). Before, it swung from 2.0 to 6.4.
   - Each line was then brought towards 5.0 syllables a second with a stretch that keeps the pitch and the voice character (rubberband with pitch and formants preserved). Each line changes by at most +35 % / −15 %, so nothing sounds processed.
   - **After: median 5.0 syllables a second; 80 % of lines sit between 3.8 and 5.3.**

     | Line | Tempo | Before → after (syllables a second) |
     |---|---|---|
     | n0 "I'm getting ants..." | ×1.35 (limit) | 2.5 → 3.4 |
     | n1 "Some ants lift..." | ×1.35 (limit) | 3.3 → 4.2 |
     | n3 "Simple maths..." | ×1.32 | 3.8 → 5.0 |
     | n12 "Good news..." | ×1.30 | 3.8 → 5.0 |
     | n14 "So my ants already exist." | ×1.33 | 3.8 → 5.0 |
     | n7, n10, n11 | ×1.05–1.13 | → 4.6–5.0 |
     | n5, n8, n15 | unchanged | 4.9–5.1 |
     | n2 "One ant..." | ×0.90 | 5.6 → 5.2 |
     | n4 "Okay, two million..." | ×0.85 (limit) | 6.3 → 5.4 |
     | n6 "Problem one..." | ×0.85 (limit) | 6.0 → 5.1 |
     | n13 "two and a half million..." | ×0.85 (limit) | 6.4 → 5.4 |
     | n9 "goes... to their nest" | ×1.20 (its own limit) | 2.0 → 2.4, slow on purpose: the script says `<slowly>` |

   - **Still a bit slow: the opening line (3.4).** ElevenLabs drew out "I'm..." and "work!", and pushing it further than ×1.35 risks a robotic sound. The n0 re-take below would fix it properly.

1. **Dead air cut: 56.8 s became 44.9 s,** then 40.9 s after evening out the speed.
   - Pauses between lines went from about 1–1.5 s down to 0.06–0.14 s.
   - Pauses inside a line are capped at 0.24 s after a full stop or question mark, and 0.20 s elsewhere.
   - **The comic beats keep more room** (0.22–0.42 s), so they land:
     - "to work! | Genius."
     - "Okay, | two million."
     - "I'm not going to work. | I'm spinning."
     - "this smell trail goes... | to their nest." (the longest beat, 0.42 s)
     - "Wait. | Ants carry food to the nest."
     - "Still genius. | So tomorrow..."
   - Only truly silent audio was removed, with 6 ms fades at every cut so there are no clicks.
2. **No lines cut.** All 16 lines are in, and the length fits the 40–50 s target.
3. **Levels:** one volume level per line and a safety limiter.
   - **The opening line sits 1.5 dB louder than the rest**, so the hook is the loudest moment.
   - The final mix goes to −16 LUFS with peaks at or below −2 dBFS.

**Checks:**
- **Words:** every scripted word is there. Two speech-to-text models checked the take; three words need your ear:
  - **n2 "Me: about 70 kilos": both models hear "May".** ElevenLabs may have said "May". If it sounds wrong to you, re-take this line.
  - **n5 "Lift-off!":** the larger model hears "Lift up"; the smaller one hears "Lift off". It's probably fine, since the caption will say "LIFT-OFF!".
  - **n6 "different ways":** the larger model hears "weights"; the smaller one hears "ways". It's probably fine.
  - The other flags are only how things are written ("2 million", "Problem 1") or how the check reads a short cut line ("this mill trail" for "this smell trail"; the full take is heard correctly).
- **Retention gate:**

  | Check | Result | Target |
  |---|---|---|
  | First word | 0.00 s | ≤ 0.1 s |
  | Pace | 2.74 words a second (was 2.49) | ≥ 2.8 (just under) |
  | Voice coverage | 96 % | ≥ 75 % |
  | Longest gap | 0.14 s | ≤ 0.6 s |
  | Tail after the last word | 0.19 s | ≤ 0.3 s |
  | Clipped samples | 0 | 0 |

  - The pace is just under target, mostly because of the slow opening and the deliberately slow n9.
- **Pitch:** the checker flags many lines as "thin" (up to 329 Hz on "I'm the LUNCH!") and two as "deep". That's the voice being expressive: shouting and excited lines go up, and deadpan lines go down. It isn't a fault.
- **Energy:**

  | Line | Range | Move | Punch |
  |---|---|---|---|
  | **n0 (opening)** | 10.4 st | 0.42 | **6.0 dB** (was 5.5) |
  | n4 ("Okay, two million...") | 7.9 st | 0.39 | 7.9 dB |
  | n13 ("two and a half million...") | 14.8 st | 0.61 | 7.2 dB |
  | Median | 10.3 st | 0.41 | 7.0 dB |

  - **The opening is still a little under the punch target** (6.0 dB, against 6.5 dB). Evening out the speed helped, but the re-take is the real fix.

**Optional re-takes (only these lines, everything else stays):**
```
<shouting> <excited> I'm getting ANTS to carry me to WORK! <smug> Genius.
```
```
<confident> One ant: three milligrams. <proudly> MEE: about seventy kilos.
```
Tip: generate 3–4 takes of each and send the best. For n2, the spelling "Mee" helps ElevenLabs say "me" and not "May".

| Key | Start (s) | Line |
|---|---|---|
| n0 |  0.00 | I'm getting ants to carry me to work. Genius. |
| n1 |  3.85 | Some ants lift 50 times their weight. |
| n2 |  6.03 | One ant: three milligrams. Me: about 70 kilos. |
| n3 |  9.55 | Simple maths: half a million ants. Easy. |
| n4 | 12.19 | Okay, two million. Not every ant's a weightlifter. |
| n5 | 15.56 | Lift-off! |
| n6 | 16.31 | Problem one: most ants pull different ways. |
| n7 | 18.60 | I'm not going to work. I'm spinning. |
| n8 | 20.57 | Problem two: they don't read maps. They follow smells. |
| n9 | 23.52 | And this smell trail goes... to their nest. |
| n10 | 27.55 | Wait. Ants carry food to the nest. |
| n11 | 29.77 | I'm not the passenger. I'm the lunch. |
| n12 | 31.96 | Good news: 20 quadrillion ants live on Earth. |
| n13 | 34.58 | That's two and a half million for every human. |
| n14 | 37.15 | So my ants already exist. |
| n15 | 39.04 | Still genius. So tomorrow... |

**Files:** `build/split_voice.py` (the cut, rerunnable), `build/audio/vo/n0.wav` … `n15.wav`, `build/audio/vo/lines.json` (word times for the captions), `build/events.json` (where each line starts).
