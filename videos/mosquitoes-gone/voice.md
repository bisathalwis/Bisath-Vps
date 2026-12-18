# What If Every Mosquito Disappeared? Voice (Stage 2)

**Source:** your Google AI Studio take (Gemini TTS, voice Rasalgethi), `voice/aistudio-original.wav` (53.65 s, 24 kHz mono).
**Result:** `voice/full.mp3`, **53.7 s**, with every one of the 139 script words, in order.

**What I did:**
- Cut each line from the take using speech-to-text word times, and trimmed it to its speech.
- Shortened only the long silent gaps inside a line: at most 0.28 s after a full stop or question mark, 0.20 s anywhere else. That removed 0.9 s in all.
- Spaced the lines with a 0.2 s beat. Longer beats where they matter: 0.8 s after "Most of them young children.", and 0.6 s before the twist ("Scientists already…") and before the button line.
- Speed and pitch are unchanged: every line plays at ×1.00. There's one gain per line, 10–20 ms fades at every join, and a light de-click.

**Checks:**
- **Transcript diff:** 139 words heard for 139 in the script. No repeated, extra or missing words. The only differences are spellings ("a.m." heard as "a m", "six hundred thousand" written as "600,000").
- **Clicks:** the detector flags 49 spots in the cleaned voice and 47 in your original take, at matching places. These are the voice's own sharp consonants, not splices.

| Key | Starts at (s) | Length (s) | Line |
|---|---|---|---|
| n0 | 0.00 | 2.75 | Every mosquito on Earth just vanished. |
| n1 | 2.95 | 3.04 | Sounds perfect. But wait till you see who misses them. |
| n2 | 6.20 | 3.82 | No more bites. No more buzzing in your ear at 3 a.m. |
| n3 | 10.22 | 2.75 | And mosquitoes are the deadliest animal on Earth. |
| n4 | 13.16 | 3.21 | Malaria alone kills about six hundred thousand people a year. |
| n5 | 16.57 | 1.38 | Most of them young children. |
| n6 | 18.75 | 3.99 | So, gone forever? Easy choice, right? Not so fast. |
| n7 | 22.94 | 3.04 | Only the females bite. They need blood to make their eggs. |
| n8 | 26.19 | 3.75 | The males drink nectar, and some mosquitoes even pollinate flowers. |
| n9 | 30.14 | 5.39 | Their babies feed fish. And in the Arctic, giant swarms feed migrating birds. |
| n10 | 35.74 | 3.86 | But many scientists think nature would cope. Other insects would fill the gap. |
| n11 | 39.80 | 3.50 | And here's the twist. We might actually do it. |
| n12 | 43.90 | 3.44 | Scientists already release mosquitoes built so their daughters die. |
| n13 | 47.93 | 4.55 | So… here's the button. Like if you'd press it. Comment NO if you wouldn't. |
