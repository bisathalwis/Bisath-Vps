"""Pace gate for the Big-Brain style (episode 8 on): something must change on screen every 1-1.5 s.

    python tools/pace_check.py <build_dir> [max_gap_s]

Reads the beat list from the episode's world source and the runtime from events.json:
  BEATS = [[t, 'what changes'], ...]   in build/_work/*.js or build/lib/world.js
  (numbers only; each entry is one visible change: a camera move, new object, tag, cutaway, whip, impact)
Hidden joins (SJ = [{ t: ..., kind: ... }]) also count as changes.

Targets: no gap longer than max_gap_s (default 1.5 s) from 0 to scene_end, and an average of
at least 0.7 changes per second. Exit code 1 if anything says FIX.
"""
import json
import re
import sys
from pathlib import Path

B = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
MAX_GAP = float(sys.argv[2]) if len(sys.argv) > 2 else 1.5
runtime = float(json.loads((B / "events.json").read_text()).get("scene_end", 60.0))

srcs = sorted((B / "_work").glob("*.js")) if (B / "_work").is_dir() else []
if not srcs:
    srcs = [B / "lib" / "world.js"]
text = "\n".join(p.read_text() for p in srcs if p.exists())

m = re.search(r"\bBEATS\s*=\s*\[(.*?)\n\s*\];", text, re.S)
if not m:
    print("FIX  no `BEATS = [[t, 'what changes'], ...];` list found in", ", ".join(str(p) for p in srcs))
    sys.exit(1)
beats = []
for row in re.finditer(r"\[\s*([0-9]+(?:\.[0-9]+)?)\s*,\s*(['\"])(.*?)\2\s*\]", m.group(1)):
    beats.append((float(row.group(1)), row.group(3)))
for j in re.finditer(r"\{\s*t\s*:\s*([0-9]+(?:\.[0-9]+)?)\s*,\s*kind\s*:\s*'(\w+)'", text):
    beats.append((float(j.group(1)), f"[{j.group(2)} join]"))
beats.sort()

times = [0.0] + [t for t, _ in beats if 0 <= t <= runtime] + [runtime]
gaps = [(b - a, a, b) for a, b in zip(times, times[1:])]
bad = [g for g in gaps if g[0] > MAX_GAP + 1e-6]
rate = len(beats) / runtime if runtime else 0

print(f"{len(beats)} changes over {runtime:.2f} s = {rate:.2f} per second")
for g, a, b in bad:
    nxt = next((d for t, d in beats if abs(t - b) < 1e-6), "the end")
    print(f"FIX  {g:.2f} s with nothing new: {a:.2f} -> {b:.2f} (next: {nxt})")
ok_rate = rate >= 0.7
print(("OK  " if ok_rate else "FIX ") + f"average {rate:.2f} changes/s (target >= 0.7)")
print(("OK  " if not bad else "FIX ") + f"longest gap {max(gaps)[0]:.2f} s (target <= {MAX_GAP} s)")
sys.exit(0 if ok_rate and not bad else 1)
