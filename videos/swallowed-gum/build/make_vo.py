"""Build per-line WAVs, word timings, lip-sync envelopes, lines.json & events.json for Ep 32 (swallowed-gum)."""
import json
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
SRC = HERE.parent / "voice" / "full.wav"
VO = HERE / "audio" / "vo"
VO.mkdir(parents=True, exist_ok=True)

WHISPER = json.loads((VO / "whisper_words.json").read_text())["words"]

# Exact 139 Whisper words matching the user's clean zero-tag voiceover verbatim!
SPEC = [
    ("n0",  0,  11, "You just swallowed your gum... and your brain screams, seven years!"),
    ("n1",  11, 22, "Every teacher swore it glues to your stomach until next decade."),
    ("n2",  22, 32, "Relax. That's completely fake! Follow the piece down right now."),
    ("n3",  32, 44, "Stomach acid splashes it — and strips the sugar and flavor in minutes."),
    ("n4",  44, 54, "The chewy rubber base? Acid can't touch a single bit!"),
    ("n5",  54, 64, "Wait... if nothing digests it, why isn't it stuck forever?"),
    ("n6",  64, 73, "Because your gut doesn't wait around to melt it!"),
    ("n7",  73, 84, "Strong muscle waves called peristalsis squeeze it right down the tunnel."),
    ("n8",  84, 97, "Right beside corn skins and seeds — usually out in just a few days!"),
    ("n9",  97, 108, "Swallow tons of wads or coins habitually? Doctors found rare blockages."),
    ("n10", 108, 113, "One accidental piece? Totally harmless!"),
    ("n11", 113, 126, "Be honest — how many pieces did you swallow as a kid? Comment below!"),
    ("n12", 126, 139, "Like if an adult scared you too... the second you swallowed your gum!"),
]

with wave.open(str(SRC), "rb") as wf:
    sr = wf.getframerate()
    ch = wf.getnchannels()
    raw = wf.readframes(wf.getnframes())

arr = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
if ch > 1:
    arr = arr.reshape(-1, ch)
    mono = arr.mean(axis=1)
else:
    mono = arr
    arr = mono[:, None]
total_dur = len(mono) / sr

borders = [0.0]
for idx in range(len(SPEC) - 1):
    prev_end = WHISPER[SPEC[idx][2] - 1]["e"]
    next_start = WHISPER[SPEC[idx + 1][1]]["s"]
    borders.append(round((prev_end + next_start) * 0.5, 4))
borders.append(round(total_dur, 4))

lines_out = {}
vo_starts = {}
fade = int(0.012 * sr)

for idx, (key, i0, i1, text) in enumerate(SPEC):
    t0, t1 = borders[idx], borders[idx + 1]
    s0 = max(0, int(round(t0 * sr)))
    s1 = min(len(mono), int(round(t1 * sr)))
    seg = arr[s0:s1].copy()
    if len(seg) > 2 * fade:
        ramp = (np.linspace(0.0, 1.0, fade) ** 2)[:, None]
        seg[:fade] *= ramp
        seg[-fade:] *= ramp[::-1]
    seg_i16 = np.clip(np.round(seg * 32767.0), -32768, 32767).astype(np.int16)
    with wave.open(str(VO / f"{key}.wav"), "wb") as out_wf:
        out_wf.setnchannels(arr.shape[1])
        out_wf.setsampwidth(2)
        out_wf.setframerate(sr)
        out_wf.writeframes(seg_i16.tobytes())

    mseg = mono[s0:s1]
    hop = max(1, int(sr / 50))
    env = [float(np.sqrt(np.mean(mseg[p:p + hop] ** 2) + 1e-12)) for p in range(0, len(mseg), hop)]
    peak = max(env) if env else 1.0
    env = [round(min(1.0, v / max(peak, 1e-4)), 3) for v in env]

    words_list = [[w["w"].upper(), round(max(0.0, w["s"] - t0), 3), round(max(0.0, w["e"] - t0), 3)] for w in WHISPER[i0:i1]]
    dur = round((s1 - s0) / sr, 3)
    vo_starts[key] = round(t0, 3)
    lines_out[key] = {
        "voice": "user_clean_ep32",
        "engine": "User clean take (0 spoken tags, 0 pitch/speed edit)",
        "gain_db": 0.0,
        "text": text,
        "duration": dur,
        "words": words_list,
        "env": env,
    }
    print(f"{key:4s} [{i0:3d}:{i1:3d}] {t0:5.2f} -> {t1:5.2f} ({dur:4.2f}s)")

(VO / "lines.json").write_text(json.dumps(lines_out, indent=1), encoding="utf-8")

events = {
    "episode": "swallowed-gum",
    "number": 32,
    "scene_end": round(total_dur + 0.55, 2),
    "vo": vo_starts,
    "captioned": [s[0] for s in SPEC],
    "sfx": {
        "gulp": 0.85,
        "alarm_7yr": 3.20,
        "whoosh_dive": 12.60,
        "acid_splash": 14.90,
        "shield_ping": 20.50,
        "wave_start": 28.60,
        "wave_end": 33.60,
        "blockage_thud": 42.60,
        "safe_chime": 45.30,
    },
}
(HERE / "events.json").write_text(json.dumps(events, indent=2), encoding="utf-8")
print(f"DONE! {len(SPEC)} lines, total_dur={total_dur:.3f}s, scene_end={events['scene_end']:.2f}s")
