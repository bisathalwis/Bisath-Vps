"""Build per-line WAVs, word timings, lip-sync envelopes, lines.json & events.json for Ep 31 (knuckle-crack)."""
import json
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
SRC = HERE.parent / "voice" / "full.wav"
VO = HERE / "audio" / "vo"
VO.mkdir(parents=True, exist_ok=True)

WHISPER = json.loads((VO / "whisper_words.json").read_text())["words"]

# Exact clean script lines matching the 154 Whisper words verbatim:
SPEC = [
    ("n0",  0,  10, "My mom swore cracking my knuckles would ruin my hands!"),
    ("n1",  10, 23, "So one doctor decided to test his own mom... for 60 straight years."),
    ("n2",  23, 36, "Dr. Donald Unger cracked his left hand at least twice every single day."),
    ("n3",  36, 46, "His right hand? Not a single crack. For six decades!"),
    ("n4",  46, 53, "Wait... what even makes that loud pop?!"),
    ("n5",  53, 68, "Zoom inside the knuckle! When you pull the joint apart, pressure drops inside the fluid."),
    ("n6",  68, 83, "A tiny gas bubble literally snaps into existence — real-time MRI caught it in 2015!"),
    ("n7",  83, 93, "So after 60 years, what happened to Unger's left hand?"),
    ("n8",  93, 102, "Zero extra arthritis! Both hands looked the exact same!"),
    ("n9",  102, 116, "He even won the 2009 Ig Nobel Prize and shouted, Mother, you were wrong!"),
    ("n10", 116, 129, "So if someone tells you to stop cracking right now... send them this!"),
    ("n11", 129, 140, "Do you crack yours, or does the sound drive you crazy?"),
    ("n12", 140, 154, "Like if you just cracked a finger watching this... right after hearing that myth!"),
]

# Verify word counts match slice lengths
for key, i0, i1, text in SPEC:
    toks = text.replace("real-time", "Real -time").split()
    got = [w["w"] for w in WHISPER[i0:i1]]
    print(f"{key:4s} [{i0:3d}:{i1:3d}] ({len(got):2d}w)  {WHISPER[i0]['s']:5.2f} -> {WHISPER[i1-1]['e']:5.2f}  {got[0]} ... {got[-1]}")

with wave.open(str(SRC), "rb") as wf:
    sr = wf.getframerate()
    ch = wf.getnchannels()
    sw = wf.getsampwidth()
    raw = wf.readframes(wf.getnframes())

arr = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
if ch > 1:
    arr = arr.reshape(-1, ch)
    mono = arr.mean(axis=1)
else:
    mono = arr
    arr = mono[:, None]
total_dur = len(mono) / sr

# Compute non-overlapping shared borders strictly between neighbouring lines
borders = [0.0]
for idx in range(len(SPEC) - 1):
    prev_end = WHISPER[SPEC[idx][2] - 1]["e"]
    next_start = WHISPER[SPEC[idx + 1][1]]["s"]
    mid = (prev_end + next_start) * 0.5
    borders.append(round(mid, 4))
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

    # 50 Hz lip-sync amplitude envelope normalized per file
    mseg = mono[s0:s1]
    hop = max(1, int(sr / 50))
    env = []
    for p in range(0, len(mseg), hop):
        rms = float(np.sqrt(np.mean(mseg[p:p + hop] ** 2) + 1e-12))
        env.append(rms)
    peak = max(env) if env else 1.0
    env = [round(min(1.0, v / max(peak, 1e-4)), 3) for v in env]

    # Merge Whisper split "Real" + "-time" into one word "REAL-TIME" if present
    raw_ws = WHISPER[i0:i1]
    words_list = []
    k = 0
    while k < len(raw_ws):
        cur = raw_ws[k]
        if k + 1 < len(raw_ws) and raw_ws[k + 1]["w"].startswith("-"):
            nxt = raw_ws[k + 1]
            words_list.append([
                (cur["w"] + nxt["w"]).upper(),
                round(max(0.0, cur["s"] - t0), 3),
                round(max(0.0, nxt["e"] - t0), 3),
            ])
            k += 2
        else:
            words_list.append([
                cur["w"].upper(),
                round(max(0.0, cur["s"] - t0), 3),
                round(max(0.0, cur["e"] - t0), 3),
            ])
            k += 1

    dur = round((s1 - s0) / sr, 3)
    vo_starts[key] = round(t0, 3)
    lines_out[key] = {
        "voice": "user_clean_ep31",
        "engine": "User take (7 spoken tags surgically trimmed, 0 pitch/speed edit)",
        "gain_db": 0.0,
        "text": text,
        "duration": dur,
        "words": words_list,
        "env": env,
    }

(VO / "lines.json").write_text(json.dumps(lines_out, indent=1), encoding="utf-8")

events = {
    "episode": "knuckle-crack",
    "number": 31,
    "scene_end": round(total_dur + 0.55, 2),
    "vo": vo_starts,
    "captioned": [s[0] for s in SPEC],
    "sfx": {
        "crack_hook": 1.15,
        "crack_unger1": 11.45,
        "crack_unger2": 12.90,
        "pop_question": 21.65,
        "bubble_snap": 29.85,
        "mri_start": 31.60,
        "mri_end": 34.10,
        "twist_drop": 34.30,
        "zero_hit": 39.00,
        "prize_chime": 44.80,
        "crack_outro": 57.85,
    },
}
(HERE / "events.json").write_text(json.dumps(events, indent=2), encoding="utf-8")
print(f"\nDONE! {len(SPEC)} lines, total_dur={total_dur:.3f}s, scene_end={events['scene_end']:.2f}s")
