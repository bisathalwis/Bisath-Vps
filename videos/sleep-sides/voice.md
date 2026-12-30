# Stage 2: Voice — Episode 28 (`sleep-sides`)

**Source:** User upload (`uploaded_media_0_1798650106059.wav` → `voice/aistudio-original.wav`, `51.44 s`, 24 kHz mono)
**Option chosen:** **B** — keep this take and slice out unwanted spoken tags/breaths cleanly inside silence (House Rule 4: **no** pitch-shifting, time-stretching, cloning, or synthesis).

## Removed unwanted audio (cut cleanly in silence)
- `0.00–1.44 s` — opening sleepy `"Mmm."` hum
- `7.70–8.95 s` — spoken tag `"Curious."`
- `17.50–17.90 s` — inhale breath before `"Gravity..."` (`n4`)
- `27.82–30.08 s` — sigh/breath `"Ah."` before `"The whole J..."` (`n7`)

## Cut output
- Script: `build/split_voice.py`
- Full preview: `voice/full.mp3` (**`46.11 s`**, down from `51.44 s`)
- Split lines: `build/audio/vo/n0.wav` – `n12.wav` + `lines.json` + `events.json`

| Line | Start | Dur | Gain | Pitch | Range | Pace | Status |
|---|---|---|---|---|---|---|---|
| `n0` | `0.00s` | `5.97s` | `-4.3 dB` | `204 Hz` | `15.8 st` | `2.01 w/s` | Sleepy hook; `0.32s` natural pause after `"bed,"` (no speed change) |
| `n1` | `6.22s` | `2.81s` | `-4.2 dB` | `233 Hz` | `19.2 st` | `2.85 w/s` | OK |
| `n2` | `9.21s` | `3.14s` | `-5.1 dB` | `198 Hz` | `13.9 st` | `3.18 w/s` | OK |
| `n3` | `12.65s` | `1.94s` | `-3.3 dB` | `122 Hz` | `17.5 st` | `2.58 w/s` | OK |
| `n4` | `14.87s` | `3.92s` | `-4.5 dB` | `233 Hz` | `9.8 st` | `2.55 w/s` | OK |
| `n5` | `19.01s` | `2.74s` | `-4.6 dB` | `195 Hz` | `10.9 st` | `3.28 w/s` | OK |
| `n6` | `22.02s` | `2.54s` | `-3.1 dB` | `155 Hz` | `16.9 st` | `3.15 w/s` | OK |
| `n7` | `24.80s` | `2.27s` | `-6.4 dB` | `216 Hz` | `10.6 st` | `3.08 w/s` | OK |
| `n8` | `27.27s` | `2.51s` | `-4.8 dB` | `173 Hz` | `11.4 st` | `2.79 w/s` | OK |
| `n9` | `30.13s` | `2.90s` | `-3.1 dB` | `159 Hz` | `17.2 st` | `3.10 w/s` | ASR heard `"Right"` for `"Wait"` (homophone) |
| `n10` | `33.31s` | `4.42s` | `-4.6 dB` | `185 Hz` | `15.7 st` | `2.26 w/s` | OK |
| `n11` | `38.03s` | `3.66s` | `-4.7 dB` | `183 Hz` | `15.2 st` | `3.01 w/s` | OK |
| `n12` | `41.93s` | `3.08s` | `-4.6 dB` | `125 Hz` | `16.0 st` | `3.25 w/s` | ASR heard `"your"` for `"you're"` (homophone) |

**Result:** All 13 lines present, zero spoken tags/sighs remaining, expressive pitch range (`9.8–19.2 st`), normalized with `-1 dBFS` safety limiter.
