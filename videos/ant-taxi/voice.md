# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your second ElevenLabs recording (3:08 PM, `voice/elevenlabs-original.wav`, 56.8 s), used as recorded. You sent it in place of the 3:06 PM take.

**Listen:** `voice/full.mp3` (44.9 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** cuts and volume only. Nothing is sped up, slowed down or pitch-shifted.

1. **Dead air cut: 56.8 s became 44.9 s.**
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
  | Pace | 2.49 words a second | ≥ 2.8 (flagged, see below) |
  | Voice coverage | 97 % | ≥ 75 % |
  | Longest gap | 0.13 s | ≤ 0.6 s |
  | Tail after the last word | 0.20 s | ≤ 0.3 s |

  - **Pace is flagged, but there's no dead air left** (97 % of the video has your voice). The rest is the delivery itself.
  - Episode 9 had the same flag, and you asked me to speed the finished video up 1.2×. I won't do that unless you ask again. If you'd like this one faster too, say so at Stage 4, or re-record faster.
- **Pitch:** the checker flags many lines as "thin" (up to 329 Hz on "I'm the LUNCH!") and two as "deep". That's the voice being expressive: shouting and excited lines go up, and deadpan lines go down. It isn't a fault.
- **Energy:**

  | Line | Range | Move | Punch |
  |---|---|---|---|
  | **n0 (opening)** | 10.6 st | 0.38 | **5.5 dB** |
  | n4 ("Okay, two million...") | 0.9 st | 0.21 | **9.3 dB** |
  | n6 ("Problem one...") | 9.2 st | 0.39 | 8.1 dB |
  | n13 ("two and a half million...") | 15.3 st | 0.73 | 8.0 dB |
  | n15 (loop line) | 11.8 st | **0.99** | 7.3 dB |
  | Median | 10.0 st | 0.41 | 6.4 dB |

  - **The opening is under the punch target** (5.5 dB, against 6.5 dB). Its range (10.6 st) is good, but several later lines hit harder. The house rule says the start must be the most energetic part. I raised its volume 1.5 dB, but volume can't add punch inside the line.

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
| n1 |  5.17 | Some ants lift 50 times their weight. |
| n2 |  8.09 | One ant: three milligrams. Me: about 70 kilos. |
| n3 | 11.27 | Simple maths: half a million ants. Easy. |
| n4 | 14.73 | Okay, two million. Not every ant's a weightlifter. |
| n5 | 17.60 | Lift-off! |
| n6 | 18.38 | Problem one: most ants pull different ways. |
| n7 | 20.33 | I'm not going to work. I'm spinning. |
| n8 | 22.55 | Problem two: they don't read maps. They follow smells. |
| n9 | 25.50 | And this smell trail goes... to their nest. |
| n10 | 30.31 | Wait. Ants carry food to the nest. |
| n11 | 32.68 | I'm not the passenger. I'm the lunch. |
| n12 | 34.97 | Good news: 20 quadrillion ants live on Earth. |
| n13 | 38.36 | That's two and a half million for every human. |
| n14 | 40.56 | So my ants already exist. |
| n15 | 43.03 | Still genius. So tomorrow... |

**Files:** `build/split_voice.py` (the cut, rerunnable), `build/audio/vo/n0.wav` … `n15.wav`, `build/audio/vo/lines.json` (word times for the captions), `build/events.json` (where each line starts).
