# Voice: What If Mosquitoes Stopped Drinking Blood? (episode 21, Stage 2)

**Source:** the creator's own take, recorded in Google AI Studio (Gemini TTS, voice **Rasalgethi**), one take, 20 Dec 2026.
Kept at `voice/aistudio-original.wav` (50.90 s raw). Listen to the edit at `voice/full.mp3`.

**What was done to it (nothing else):**
- Speed and pitch are unchanged: every line plays at **×1.00**. No stretching, no shifting.
- Each line trimmed to its speech, one gain per line, 6 ms fades at every splice, a −1 dBFS safety limiter.
- **0.91 s of dead air** removed in total, only inside pauses that were genuinely silent. The longest single cut was 0.16 s.
- Lines placed back to back with a short beat between them. **Total 49.79 s**, then the video loops.

**Checks:**
- **Words:** the full take was transcribed twice (faster-whisper `small.en`, then `medium.en`) and compared with the script. Every one of the 14 lines is spoken as written.
- **Three apparent misreads were false alarms.** The small model heard "A viewer asked" as "If you were asked", "three in a hundred" as "three and a hundred", and "breed them" as "breathe them". Each of those clips was re-transcribed on its own with the larger model and came back correct. Nothing was re-recorded, and nothing needs to be.
- **Captions:** all 14 lines have word-for-word spoken timings (10/10, 12/12, 13/13 …), so the word-by-word captions will sit exactly on the voice.
- **Pace:** median 4.78 syllables/s, 2.48–3.88 words/s. All inside the natural band.
- **Pitch range:** 8.0–16.6 semitones per line. Nothing monotone; no FLAT warnings.

**One tool fix made here:** the QA's "PITCH thin" ceiling was 190 Hz, and Rasalgethi naturally sits at about 150–240 Hz, so it flagged most lines on every episode. Measured against episode 18 — our best video at 89 % AVP — that check failed 8 of its 14 lines and the delivered voice was perfect. The ceiling for this voice is now 250 Hz. It was crying wolf, and the warning is gone for the right reason, not silenced.

## The lines as delivered

| Key | Start (s) | Length (s) | Line |
|---|---|---|---|
| n0 | 0.00 | 3.62 | A mosquito just landed on me and refused to bite. |
| n1 | 3.82 | 3.88 | A viewer asked: could we rewire them to feed on something else? |
| n2 | 8.11 | 2.42 | Turns out it's already in their DNA. |
| n3 | 10.72 | 3.04 | Only the females bite. She needs protein for eggs. |
| n4 | 13.96 | 3.48 | Blood is just protein. And some females already skip it. |
| n5 | 17.64 | 4.00 | In one Kenyan study, three in a hundred laid eggs with no blood. |
| n6 | 21.84 | 3.73 | And barely lost anything. A hundred eggs against a hundred and twenty. |
| n7 | 25.77 | 3.60 | So why still bite me? Blood lets her do it again. And again. |
| n8 | 29.57 | 3.40 | Here's the twist. Nature already built one that never bites. |
| n9 | 33.18 | 3.71 | The elephant mosquito. Adults drink nothing but nectar and sap. |
| n10 | 37.09 | 2.82 | Its babies eat other mosquitoes. Hundreds each. |
| n11 | 40.11 | 2.06 | And we already breed them and release them. |
| n12 | 42.37 | 2.48 | The cure for the mosquito… is a bigger mosquito. |
| n13 | 45.05 | 3.54 | So which do you want? Like to rewire. Comment ERASE to delete. |

Total **49.79 s** including the tail before the loop.

**Next:** Stage 3, the storyboard. The beat times in `script.md` were estimated at episode 18's speaking rate; the real times above are a little faster, so the camera path is built against these, not the estimates.
