# Stage 2: voice-over (your ElevenLabs take, edited for pace)

**Voice:** your own ElevenLabs recording (`voice/elevenlabs-original.wav`, 71.3 s), used as recorded.

**Listen:** `voice/full.mp3` (50.0 s). It's the voice alone, placed where each line will sit in the video.

**What I did to it:** cuts and volume only. Nothing is sped up, slowed down or pitch-shifted.

1. **Dead air cut: 71.3 s became 50.0 s.**
   - Pauses between lines went from about 1–2 s down to 0.08–0.14 s.
   - Pauses inside a line are capped at 0.24 s after a full stop or question mark, and 0.20 s elsewhere.
   - **The comic beats keep more room** (0.24–0.34 s), so they land:
     - "with lightning. | Genius."
     - "Battery: | zero percent. | Phone: | crispy."
     - "And rubber boots? | Zero protection. | Oops."
     - "With a plug. | Revolutionary."
     - "Still genius. | So tomorrow..."
   - **The breath before "Genius."** sat inside that pause and made it 0.8 s long. I trimmed it with the pause, so the beat is now about 0.3 s.
   - Only truly silent audio (plus that one breath) was removed, with 6 ms fades at every cut so there are no clicks.
2. **Two cuts:**
   - **"Amazing."** (after "...degrees Fahrenheit."): ElevenLabs spoke the `<amazed>` tag out loud. It isn't in the script, so it's gone.
   - **"Over a billion flashes a year."** (n16), cut for length: with it, the voice ran 52.5 s, over the 40–50 s target. The twist already lands on "forty times every second", and the on-screen counter will still roll past "1,000,000,000+ / YEAR".
3. **Levels:** one volume level per line and a safety limiter.
   - **The opening line sits 1.5 dB louder than the rest**, so the hook is the loudest moment.
   - The final mix goes to −16 LUFS with peaks at or below −2 dBFS.

**Checks:**
- **Words:** every scripted word is there (checked with the larger speech-to-text model).
  - The quick checker missed "Oops"; the larger model hears it ("zero protection, oops").
  - The other flags are only how numbers are written ("0%" for "zero percent").
- **Retention gate:**

  | Check | Result | Target |
  |---|---|---|
  | First word | 0.00 s | ≤ 0.1 s |
  | Pace | 2.20 words a second | ≥ 2.8 (flagged, see below) |
  | Voice coverage | 96 % | ≥ 75 % |
  | Longest gap | 0.14 s | ≤ 0.6 s |
  | Tail after the last word | 0.20 s | ≤ 0.3 s |

  - **Pace is flagged, but there's no dead air left** (96 % of the video has your voice).
  - The count is low because the lines are full of long words: "microseconds", "Fahrenheit", "appointments", "Revolutionary", and numbers like "18,000" that count as one word but take four syllables to say.
  - The other part is the deadpan delivery, which suits the character. I can't speed it up without stretching your voice.
- **Energy:**

  | Line | Range | Move | Punch |
  |---|---|---|---|
  | **n0 (opening)** | 9.6 st | 0.32 | **5.2 dB** |
  | n4 ("Safety first: rubber boots.") | 7.5 st | 0.53 | **10.8 dB** |
  | n18 (loop line) | 11.7 st | **0.74** | **8.5 dB** |
  | Median | 10.8 st | 0.38 | 7.2 dB |

  - **The opening is the weakest line for punch** (5.2 dB, against a 6.5 dB target and a 7.2 dB median). The house rule says the start must be the most energetic part. I raised its volume 1.5 dB above the other lines, but volume can't add punch inside the line.
  - Everything else is lively: the loop line "Still genius. So tomorrow..." is the most animated in the take.

**Recommended: re-take n0 only.** If you generate this one line again, I'll drop it in with the same edit; nothing else changes.
```
<shouting> <excited> I'm charging my phone with LIGHTNING! <smug> Genius.
```
Tip: generate 3–4 takes and send the punchiest. Keep "Genius." smug and short.

| Key | Start (s) | Line |
|---|---|---|
| n0 |  0.00 | I'm charging my phone with lightning. Genius. |
| n1 |  3.64 | One bolt carries about a billion joules. |
| n2 |  6.44 | My phone holds about 50,000. |
| n3 |  8.81 | That's 18,000 charges. 50 years of battery! |
| n4 | 13.02 | Safety first: rubber boots. |
| n5 | 14.68 | Here it comes! |
| n6 | 15.33 | Problem one: it's over in microseconds. |
| n7 | 18.17 | My charger sips 20 watts. |
| n8 | 20.31 | Lightning shoves in up to a trillion. |
| n9 | 23.16 | Problem two: most turns into heat, light and thunder. |
| n10 | 26.46 | The air hits 50,000 degrees Fahrenheit. |
| n11 | 29.11 | Five times hotter than the Sun's surface. |
| n12 | 31.34 | Battery: zero percent. Phone: crispy. |
| n13 | 34.38 | Problem three: lightning doesn't take appointments. |
| n14 | 37.27 | And rubber boots? Zero protection. Oops. |
| n15 | 40.22 | Good news: lightning flashes 40 times every second. |
| n17 | 43.92 | So I'm charging indoors. With a plug. Revolutionary. |
| n18 | 47.50 | Still genius. So tomorrow... |

The twist starts at 40.2 s, 80 % of the way in. The video ends at 50.0 s and loops straight back into n0.

---

## Your notes for Stage 3 (the look), recorded 9 Dec 2026
1. **The world goes realistic:** photoreal materials and lighting instead of the bright cartoon look.
2. **Better facial reactions** on the host: clear smug, shocked, nervous and proud faces that change with the lines.
3. **No mug in hand all the time:** the host only holds something when the story needs it (here: the phone, at the start and the end).

These go into a look test before the storyboard (house rule: no change to the host's look without a look test).
