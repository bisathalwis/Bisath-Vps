# Stage 2: Voice — Episode 29 (`pineapple-bite`)

**Source:** User upload (`uploaded_media_1_1798650106059.wav` → `voice/aistudio-original.wav`, `69.22 s`, 24 kHz mono)
**Option chosen:** **B** — keep this take and slice out all **11 spoken tag words** cleanly inside silence (House Rule 4: **no** pitch-shifting, time-stretching, cloning, or synthesis).

## Removed spoken tag words (cut cleanly in silence)
- `4.95–6.30 s` — `"Curious?"`
- `8.60–9.90 s` — `"Dramatic."`
- `13.95–15.20 s` — `"Excited."`
- `24.05–25.35 s` — `"Alarmed."`
- `29.75–30.86 s` — `"Playful."`
- `35.40–36.64 s` — `"Intrigued."`
- `39.50–40.72 s` — `"Smart."`
- `45.65–46.95 s` — `"Surprised."`
- `49.75–51.05 s` — `"Curious."`
- `55.95–57.15 s` — `"Grinning."`
- `59.95–61.25 s` — `"Playful."`

## Cut output
- Script: `build/split_voice.py`
- Full preview: `voice/full.mp3` (**`57.31 s`**, down from `69.22 s`)
- Split lines: `build/audio/vo/n0.wav` – `n13.wav` + `lines.json` + `events.json`

| Line | Start | Dur | Gain | Pitch | Range | Pace | Status |
|---|---|---|---|---|---|---|---|
| `n0` | `0.00s` | `4.80s` | `-4.4 dB` | `240 Hz` | `9.9 st` | `2.08 w/s` | Dramatic hook (no speed change) |
| `n1` | `5.02s` | `2.10s` | `-1.3 dB` | `195 Hz` | `11.0 st` | `3.33 w/s` | OK |
| `n2` | `7.34s` | `3.97s` | `-2.8 dB` | `195 Hz` | `8.9 st` | `2.52 w/s` | OK |
| `n3` | `11.55s` | `4.02s` | `-5.1 dB` | `173 Hz` | `12.0 st` | `2.74 w/s` | ASR spelled `"bromelain"` → `"bromilin"` |
| `n4` | `15.77s` | `4.47s` | `-2.2 dB` | `168 Hz` | `8.6 st` | `2.24 w/s` | Quick pause after `"job?"` |
| `n5` | `20.46s` | `4.40s` | `-2.6 dB` | `200 Hz` | `8.6 st` | `3.41 w/s` | OK |
| `n6` | `25.08s` | `4.49s` | `-3.2 dB` | `170 Hz` | `10.4 st` | `2.45 w/s` | OK |
| `n7` | `29.83s` | `2.86s` | `-3.3 dB` | `178 Hz` | `15.6 st` | `3.15 w/s` | OK |
| `n8` | `32.93s` | `4.75s` | `-2.6 dB` | `189 Hz` | `8.5 st` | `2.11 w/s` | ASR wrote `"70"` / `"bromilin"` (dramatic `"Heat!"` beat) |
| `n9` | `37.90s` | `2.80s` | `-5.2 dB` | `218 Hz` | `13.1 st` | `2.50 w/s` | OK |
| `n10` | `40.94s` | `4.42s` | `-3.0 dB` | `162 Hz` | `12.0 st` | `3.17 w/s` | OK |
| `n11` | `45.58s` | `2.76s` | `-4.1 dB` | `156 Hz` | `7.2 st` | `3.26 w/s` | OK |
| `n12` | `48.60s` | `3.65s` | `-5.7 dB` | `211 Hz` | `13.6 st` | `3.01 w/s` | ASR heard `"Argue"` → `"Hark you"` |
| `n13` | `52.47s` | `3.94s` | `-3.7 dB` | `169 Hz` | `15.0 st` | `3.30 w/s` | OK |

**Result:** All 14 lines present, all 11 spoken tags cleanly removed, expressive pitch range (`7.2–15.6 st`), normalized with `-1 dBFS` safety limiter.
