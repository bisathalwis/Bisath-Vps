"""Retention check: run on the script timing BEFORE rendering (reads events.json + voice lines.json).

Targets (stayed-to-watch is decided in the first second; average view percentage by dead air and the ending):
  first word <= 0.1 s | >= 3.0 words/s | voice covers >= 75 % | longest silent gap <= 0.6 s | tail after last word <= 0.3 s
Usage: python3 retention_check.py [runtime_seconds]
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent
EV = json.loads((HERE / "events.json").read_text())
LP = HERE / "audio/vo2/lines.json"
L = json.loads((HERE / "audio/vo/lines.json").read_text())
if LP.exists():
    L.update(json.loads(LP.read_text()))   # expressive takes override; missing keys fall back to the Piper takes
runtime = float(sys.argv[1]) if len(sys.argv) > 1 else EV.get("scene_end", 60.0)
spans = sorted((s, s + L[k]["duration"], k) for k, s in EV["vo"].items())
words = sum(len(re.findall(r"[A-Za-z']+", L[k]["text"])) for k in EV.get("captioned", EV["vo"]))
covered, last, gaps = 0.0, 0.0, []
for a, b, k in spans:
    if a > last:
        gaps.append((a - last, last, k))
    covered += max(0.0, b - max(a, last))
    last = max(last, b)
tail = runtime - last
checks = [
    ("first word at", spans[0][0], "s", spans[0][0] <= 0.1),
    ("words per second", words / runtime, "", words / runtime >= 3.0),
    ("voice coverage", 100 * covered / runtime, "%", covered / runtime >= 0.75),
    ("longest gap", max(gaps[1:] or [(0,)])[0], "s", max(gaps[1:] or [(0,)])[0] <= 0.6),
    ("tail after last word", tail, "s", tail <= 0.3),
]
for name, v, unit, ok in checks:
    print(f"{'OK  ' if ok else 'FIX '} {name:22s} {v:6.2f}{unit}")
print("gaps > 0.6 s:", ", ".join(f"{g:.1f}s before {k} (at {s:.1f})" for g, s, k in gaps[1:] if g > 0.6) or "none")
print(f"hook line: {L[spans[0][2]]['text']}")
