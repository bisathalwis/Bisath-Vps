# Stage 2: voice-over (steady high-energy narrator)

**Steady version (current):** you liked the full energy, but some lines crackled and the voice seemed to change between lines. Both are fixed, and the energy is kept.

**What caused it:**
1. **Clipping.** Hot takes went over full scale when saved, so the peaks broke up into crackle.
2. **A crackly reference.** The energetic reference clip had crackle baked in, and every take copied it.
3. **Over-loud levelling.** Every line was pushed hot and squashed by a limiter, which crushed each peak. This was the biggest cause.
4. **Pitch shifting each line by a different amount,** plus a rubberband click at the start of each line.

**What changed:**
- A **new clean reference** (`build/chatterbox/ref_energetic_v2.wav`). It is still our own synthetic voice.
- **Five takes per line**, saved with headroom, so they can never clip.
- **A new picker** (`adopt_steady.py`). It chooses the take with the most real intonation and penalises voice cracks and crackle; cracks no longer count as "expression".
- **One gentle processing pass** (rubberband with formants preserved). Every line is then moved to **one fixed narrator pitch (180 Hz)**, levelled at a safe speech level, and faded in and out by 15 ms.

| Every narrator line | Before (crackly) | Now (steady) |
|---|---|---|
| Clipped samples | up to 31 per line (6 of 11 lines) | 0 |
| Crackle bursts | up to 20 (after processing up to 35) | mostly 0–8 (n1 11, n5 12) |
| Pitch spread between lines | uneven, each line shifted differently | 166–189 Hz, one voice |
| Pitch range (emotion) | 9–21 semitones | 6.5–17 semitones |
| `voice_qa` | passed | all 13 lines pass |

**Files** (in `voice/`):
- `full-energetic.mp3`: the whole steady voice track, with the character lines, at their real times.
- `old-vs-steady.mp3`: n1, n4, n7 and n10, each first as the old crackly take, then the steady one.

**House voice:** this is now the narrator for every future video ("Storyteller E", in `videos/_voice/storyteller-e/`).

---

## Earlier: first high-energy version

**High-energy narrator (current):** every narrator line was re-voiced with Chatterbox in a much hotter style, at your request.
- **The reference:** a new energetic reference clip (`build/chatterbox/ref_energetic.wav`), made from our own most excited takes. It is still our own synthetic voice, not anyone real.
- **The settings:** exaggeration 0.7 and cfg 0.5.
- **The takes:** three seeds per line, keeping the most expressive take that fits its slot. Five lines are sped up 10–16% with rubberband; the pitch is kept.
- **Pitch:** evened to 170–186 Hz so it sounds like one excited person.
- **Character voices:** the British officer and the sergeant are unchanged.

| | Calm narrator (before) | Energetic narrator (now) |
|---|---|---|
| Pitch | ~120–135 Hz | ~170–186 Hz, a brighter, excited register |
| Pitch range | 6–8 semitones | 9–21 semitones |
| Pitch movement (emphasis) | ~0.8–1.0 | ~1.2–1.7 |
| Loudness range (punch on key words) | ~11–12 dB | ~15–17 dB |
| Pace | ~3.0 words/s | ~3.3 words/s |

Every line passes the speech-to-text word check and `voice_qa`, and every line fits the existing camera timing.

**Files** (in `voice/`):
- `full-energetic.mp3`: the whole new voice track.
- `calm-vs-energetic.mp3`: three lines (n1, n4, n7), each read first the old way, then the new way.

The calm Chatterbox takes are kept in `build/audio/vo_cbx_calm/`.

---

## Earlier: Stage 2 voice-over (approved: option B, Chatterbox)

**Hook update:** n1 was re-recorded as "This bear was a real corporal in World War Two, and how he joined is ridiculous." The take is the best of six Chatterbox seeds (seed 5): every word correct, 8.5 semitones of pitch range, "corporal" at 1.58 s. The other lines keep their times. `hook-preview.mp4` shows the first 5.5 s with the snare hit and salute whoosh.

The Chatterbox takes are now the build voice (`build/audio/vo/`); the Kokoro takes are kept in `build/audio/vo_kokoro/`. The timing in `build/events.json` is the Chatterbox timing.

**Runtime:** 59.5 s.

**Retention check:**
- First word at 0.00 s
- 3.01 words/s
- 96 % voice coverage
- Longest gap 0.21 s

**Gates:** every line passed the speech-to-text word check and `voice_qa`, which checks words, pauses, rushing, pitch, flatness and pace.

**Files** (all in `voice/`):
- `full-kokoro.mp3`: **Option A**, the whole voice track on our usual engine, now in its new natural mode (v3). Final timing, no music yet.
- `full-chatterbox.mp3`: **Option B**, the same script on Chatterbox. It's an open-source, MIT-licensed model with more human-like rhythm and breathing. It uses our own Storyteller C voice as its timbre reference, so it is no one's real voice.
- `compare-kokoro-vs-chatterbox.mp3`: five lines, each read first as A, then as B.
- `before-after.mp3`: three lines, each read first the old way (v2), then the new way (Kokoro v3).
- `lines/NN-key.mp3`: Option A, one file per line. To re-voice a line, name it by its number.

**Both options passed the same gates:**
- The word check and `voice_qa` (words, pauses, rushing, pitch, flatness, pace).
- About 60 s long, at 3.01 words per second.

For Chatterbox, each line is the best of several takes. "Edinburgh" is respelled so it's pronounced correctly.

**What changed to make it more natural (voice engine v3):**
- **Whole sentences in one pass.** Before, every sentence was voiced separately and glued together, so each one sounded isolated. Now each line is read in one go, so the intonation flows like a real reader. The only inserted pause is the written "..." beat.
- **No artificial pitch lifts.** Moods now change only pace and loudness, which removes the slightly processed sound.
- **New gentle moods:** `warm` and `amused`.
- **The name:** "Wojtek" is respelled for the voice engine as "Voy-tek", the real Polish pronunciation. The old spelling came out as "Voidek".

| # | Start (s) | Length (s) | Speaker | Mood | Line |
|---|---|---|---|---|---|
| 01 |  0.00 | 4.89 | Narrator | sly | This bear was a real corporal in World War Two, and how he joined is ridiculous. |
| 02 |  5.54 | 5.22 | Narrator | neutral | In 1942, Polish soldiers in Iran bought an orphaned bear cub from a young boy. |
| 03 | 10.95 | 4.97 | Narrator | warm | They named him Wojtek and fed him milk from a vodka bottle. He grew, and grew, and grew. |
| 04 | 16.12 | 4.01 | Narrator | amused | He wrestled with the soldiers, drank their beer, and even ate their cigarettes. |
| 05 | 20.33 | 3.40 | Narrator | neutral | Then the army was sent to Italy. But there was one big problem. |
| 06 | 23.93 | 3.54 | British officer | deadpan | Sorry, chaps. Absolutely no animals on this ship. |
| 07 | 27.67 | 3.52 | Narrator | sly | So the soldiers had an idea... they made him a soldier too. |
| 08 | 31.39 | 2.18 | Sergeant | proud | Private Wojtek, reporting for duty, sir! |
| 09 | 33.77 | 7.46 | Narrator | neutral | Then came the Battle of Monte Cassino. Soldiers say Wojtek carried heavy crates of artillery shells, right in the middle of the battle. |
| 10 | 41.44 | 4.60 | Narrator | proud | So they promoted him to corporal... and made him their badge: a bear, carrying a shell. |
| 11 | 46.24 | 3.52 | Narrator | warm | After the war, Corporal Wojtek retired to Edinburgh Zoo. |
| 12 | 49.96 | 5.35 | Narrator | warm | His old army friends still came to visit, and tossed him cigarettes, just like old times. |
| 13 | 55.51 | 3.78 | Narrator | sly | Not bad, for a bear who joined the army... just to catch a boat. |
