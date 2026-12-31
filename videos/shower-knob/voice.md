# Stage 2: Voice — Episode 30 (`shower-knob`)

**Source:** Clean user re-record (`uploaded_media_1798699619263.wav` → `voice/aistudio-original.wav`, `55.17 s`, 24 kHz mono)
**Zero spoken tags!** Trimmed leading/trailing silence and tightened dead pauses only (House Rule 4: **no** pitch-shifting, time-stretching, cloning, or synthesis).

## Cut output
- Script: `build/split_voice.py`
- Full preview: `voice/full.mp3` (**`53.88 s`**, down from `55.17 s`)
- Split lines: `build/audio/vo/n0.wav` – `n11.wav` + `lines.json` + `events.json`

| Line | Start | Dur | Gain | Pitch | Range | Pace | Status |
|---|---|---|---|---|---|---|---|
| `n0` | `0.00s` | `5.75s` | `-5.0 dB` | `233 Hz` | `14.4 st` | `2.43 w/s` | High-energy hook (quick flow after `"millimeter"`) |
| `n1` | `5.97s` | `4.75s` | `-6.1 dB` | `202 Hz` | `7.8 st` | `2.74 w/s` | OK |
| `n2` | `10.92s` | `4.94s` | `-4.9 dB` | `238 Hz` | `11.7 st` | `2.63 w/s` | ASR wrote `"twenty"` → `"20"` |
| `n3` | `16.10s` | `2.11s` | `-5.8 dB` | `229 Hz` | `6.1 st` | `3.32 w/s` | OK |
| `n4` | `18.40s` | `4.65s` | `-6.2 dB` | `209 Hz` | `9.9 st` | `2.37 w/s` | Energetic quick flow after `"cold!"` |
| `n5` | `23.27s` | `4.38s` | `-5.7 dB` | `147 Hz` | `12.9 st` | `3.20 w/s` | ASR heard `"gasp"` → `"gassed"` |
| `n6` | `27.93s` | `4.07s` | `-6.1 dB` | `219 Hz` | `16.9 st` | `2.21 w/s` | OK |
| `n7` | `32.23s` | `2.70s` | `-4.9 dB` | `157 Hz` | `9.4 st` | `2.59 w/s` | OK |
| `n8` | `35.15s` | `3.14s` | `-5.4 dB` | `215 Hz` | `12.6 st` | `3.82 w/s` | ASR heard `"them"` → `"him"` |
| `n9` | `38.63s` | `4.33s` | `-5.8 dB` | `218 Hz` | `10.1 st` | `2.77 w/s` | OK (short quiet beat before twist!) |
| `n10` | `43.20s` | `4.92s` | `-6.4 dB` | `197 Hz` | `12.0 st` | `3.25 w/s` | OK |
| `n11` | `48.33s` | `4.70s` | `-6.6 dB` | `216 Hz` | `10.9 st` | `2.77 w/s` | OK |

**Result:** All 12 lines present, **zero spoken tags**, **zero missing words**, strong pitch range (`6.1–16.9 st`), balanced loudness (`-4.9` to `-6.6 dB`).
