"""Retention edit: speed-ramp the silent gaps between voice lines (no hard cuts, the camera just moves faster).

Writes warp.json: a monotonic map from output time -> scene time. main.js and render.js pick it up automatically
(frames, captions and motion blur follow it). Sound cues in audio.py are in scene time: map each one to output
time with np.interp(cue, W["scene"], np.arange(len(W["scene"])) * W["dt"]) and build loops (music bars) in output time.
Set "warp": false in events.json to go back to 1x. Optional events.json keys: "scene_end" (loop point), "hold" ([[a, b], ...] kept at 1x).
Speech (plus a small margin) always plays at 1x. Gaps longer than KEEP are sped up (max MAXV), with smooth ramps.
Usage: python3 warp.py
"""
import json
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
EV = json.loads((HERE / "events.json").read_text())
L = json.loads((HERE / "audio/vo2/lines.json").read_text())
OLD = json.loads((HERE / "audio/vo/lines.json").read_text())
SCENE_END = EV.get("scene_end", 60.0)   # where the scene clock stops (the loop point)
KEEP = 0.4       # seconds of each gap kept at 1x (breathing room / reaction)
MAXV = 2.4       # fastest speed-up; faster reads as fast-forward
RAMP = 0.3       # seconds to ease in/out of a ramp
STEP = 1 / 600

speech = []
for k, s in EV["vo"].items():
    d = L[k]["duration"] if k in L else OLD[k]["duration"]
    speech.append((s - 0.08, s + d + 0.12))
speech.sort()
# hold 1x around moments the eye must catch (cat leap, sack drop, punchline sting)
for a, b in EV.get("hold", []):
    speech.append((a, b))
speech.sort()

T = np.arange(0, SCENE_END + STEP, STEP)
v = np.ones_like(T)
busy = np.zeros_like(T, dtype=bool)
for a, b in speech:
    busy |= (T >= a) & (T <= b)
# find gaps
gaps, i = [], 0
while i < len(T):
    if not busy[i]:
        j = i
        while j < len(T) and not busy[j]:
            j += 1
        gaps.append((T[i], T[j - 1]))
        i = j
    else:
        i += 1
for a, b in gaps:
    g = b - a
    if g <= KEEP + 2 * RAMP * 0.5:
        continue
    # pick a speed so the gap's length becomes ~KEEP + (g-KEEP)/MAXV, eased in and out
    w = np.clip(np.minimum(T - a, b - T) / RAMP, 0, 1)
    w = w * w * (3 - 2 * w)
    v = np.where((T >= a) & (T <= b), 1 + (MAXV - 1) * w, v)
out = np.concatenate([[0], np.cumsum(STEP / v[:-1])])
print(f"scene {SCENE_END:.2f}s -> output {out[-1]:.2f}s")
for a, b in gaps:
    ia, ib = np.searchsorted(T, a), np.searchsorted(T, b)
    print(f"  gap {a:5.2f}-{b:5.2f} ({b - a:.2f}s) -> {out[ib] - out[ia]:.2f}s")
# sample output time on a fine grid for the renderer
O = np.arange(0, out[-1], 1 / 240)
EV["warp"] = True   # main.js / render.js only use warp.json when this is set
(HERE / "events.json").write_text(json.dumps(EV))
json.dump({"dur": round(float(out[-1]), 4), "dt": 1 / 240, "scene": np.round(np.interp(O, out, T), 5).tolist()},
          open(HERE / "warp.json", "w"))
