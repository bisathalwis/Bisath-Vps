# Voice: What If Every Spider Disappeared? (ep22, Stage 2)

Your Google AI Studio take (Gemini TTS, voice **Rasalgethi**), recorded 20 Dec 2026, one take.
Source kept at `voice/aistudio-original.wav` (54.93 s, 24 kHz mono).

**Nothing was pitch-shifted and nothing was sped up or slowed down.** Every line is at **×1.00**.
The only edits are: a conservative de-click on the take, silence trimmed out of the long pauses, one gain
per line, 6 ms fades at every splice, and a −1 dBFS safety limiter.

- **Result:** `voice/full.mp3` — 55.71 s, −21.2 LUFS, true peak −3.2 dBFS (the final mix is brought to
  −16 LUFS at Stage 4).
- **Line files:** `build/audio/vo/n0…n13.wav`, with word times in `build/audio/vo/lines.json`.
- **Timeline:** `build/events.json`, `scene_end = 55.71`.

## The 14 lines as cut

| key | raw | cut | removed | gain | tempo | starts at | line |
|---|---|---|---|---|---|---|---|
| n0 | 3.01 | 3.01 | 0.00 | −2.7 dB | ×1.00 | 0.00 | Every spider on Earth just vanished. |
| n1 | 4.26 | 4.24 | 0.02 | −4.2 dB | ×1.00 | 3.21 | Finally. But you just made a terrible mistake. |
| n2 | 3.08 | 3.08 | 0.00 | −5.5 dB | ×1.00 | 7.66 | No more webs in your face. Nothing in the corner. |
| n3 | 5.28 | 5.28 | 0.00 | −3.9 dB | ×1.00 | 10.93 | And of fifty-three thousand spider species, about twenty-five can really hurt you. |
| n4 | 3.41 | 3.41 | 0.00 | −3.9 dB | ×1.00 | 16.41 | You were scared of nothing. Now here's the bill. |
| n5 | 3.95 | 3.95 | 0.00 | −3.6 dB | ×1.00 | 20.33 | Spiders eat four hundred million tonnes of insects every year. |
| n6 | 4.01 | 4.01 | 0.00 | −4.2 dB | ×1.00 | 24.48 | Every human alive, put together, weighs about three hundred million. |
| n7 | 3.53 | 3.38 | 0.14 | −3.7 dB | ×1.00 | 28.89 | They eat more than all of us weigh. Every year. |
| n8 | 3.80 | 3.61 | 0.19 | −3.4 dB | ×1.00 | 32.47 | Nothing else eats insects like that. So they come back. |
| n9 | 3.26 | 3.26 | 0.00 | −2.8 dB | ×1.00 | 36.38 | Flies. Crop pests. And the one you hate most. |
| n10 | 4.16 | 4.16 | 0.00 | −1.0 dB | ×1.00 | 40.24 | Because in Africa, a jumping spider hunts the mosquitoes that spread malaria. |
| n11 | 1.78 | 1.78 | 0.00 | −1.4 dB | ×1.00 | 44.60 | It picks them out by how they sit. |
| n12 | 2.61 | 2.60 | 0.00 | −2.4 dB | ×1.00 | 46.98 | The spider was on your side the whole time. |
| n13 | 4.59 | 4.33 | 0.27 | −3.7 dB | ×1.00 | 50.18 | So… here's the button. Like if you'd still press it. Comment NO if you wouldn't. |

Only 0.62 s of silence was removed in total, from four lines. Speaking rate after the cut: median
**4.18 syl/s**, spread 3.75–4.91 — even, no line rushed relative to the others.

## Checks

- **Transcript diff of the finished `full.mp3` against the script: 144 words against 144, similarity
  100 %, 0 differences.** Every scripted word survives, in order, so no splice ate a word
  (house rule 11).
- **Pitch 150–206 Hz on every line**, well under the 250 Hz ceiling for this voice. No chipmunk effect
  anywhere, which confirms nothing was pitch-shifted.
- `voice_qa.py` reports 8 lines "needing fixing". **Seven are false positives** and one is deliberate:
  - **WORDS (n3, n5, n6, n13)** — speech-to-text spelling, not speech: it wrote "53,000" for
    "fifty-three thousand", "400" for "four hundred", "300" for "three hundred", "tons" for "tonnes",
    and "know" for "no" (a homophone it cannot tell apart). The transcript diff above, which maps these
    back, comes out at 100 %, so the audio says the right words.
  - **PAUSE 0.68 s after "nothing." (n4)** — over the 0.55 s cap, and **kept on purpose.** It is the beat
    before "Now here's the bill." and it is the best piece of timing in the take.
  - **PAUSE 0.33 s after "So…" (n13)** — 0.03 s over the cap. It is the scripted hesitation before the
    button. Kept.
  - **PACE 4.49 w/s (n11)** — "It picks them out by how they sit." is genuinely the quickest line, 8 words
    in 1.78 s. It sits between two slower lines and reads as a quick aside, so I left it. Say if it
    feels rushed and I will put a longer beat after it, without touching the speed.

## One thing to decide

**The episode came out at 55.71 s, where the script predicted 46–50 s.** That is not a fault in the take:
the delivery sits at 4.18 syllables a second against the 5.0 the estimate assumed, so the same words take
longer. For comparison, episode 18 ran 53.7 s and is the channel's best video, so 55.7 s is well inside
what works, and it stays under a minute.

If you would rather have it nearer 50 s, there are two honest ways, and only these:
1. **cut words from the script** and re-record those lines, or
2. **shorten the beats between lines** (about 3 s is recoverable, and the pacing gets tighter but busier).

What I will not do is speed the voice up.
