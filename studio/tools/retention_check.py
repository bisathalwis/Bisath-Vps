"""Retention gate: run on the voice timing BEFORE building the storyboard (reads events.json + audio/vo/lines.json).

    python tools/retention_check.py <build_dir>

Targets (stayed-to-watch is decided in the first second; average view percentage is lost to dead air and the ending):
  first word <= 0.1 s | >= 2.8 words/s | voice covers >= 75 % | longest gap <= 0.6 s | tail after last word <= 0.3 s
Exit code 1 if anything says FIX.
"""
import json
import re
import sys
from pathlib import Path

B = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
EV = json.loads((B / "events.json").read_text())
L = json.loads((B / "audio" / "vo" / "lines.json").read_text())
runtime = float(EV.get("scene_end", 60.0))
spans = sorted((s, s + float(L[k]["duration"]), k) for k, s in EV["vo"].items())
words = sum(len(re.findall(r"[A-Za-z0-9][A-Za-z0-9',.]*", L[k]["text"])) for k in EV.get("captioned", EV["vo"]))
covered, last, gaps = 0.0, 0.0, []
for a, b, k in spans:
    if a > last:
        gaps.append((a - last, last, k))
    covered += max(0.0, b - max(a, last))
    last = max(last, b)
tail = runtime - last
inner = [g for g in gaps if g[1] > 0]
longest = max(inner)[0] if inner else 0.0
checks = [
    ("first word at", spans[0][0], "s", spans[0][0] <= 0.1),
    ("words per second", words / runtime, "", words / runtime >= 2.8),
    ("voice coverage", 100 * covered / runtime, "%", covered / runtime >= 0.75),
    ("longest gap", longest, "s", longest <= 0.6),
    ("tail after last word", tail, "s", tail <= 0.3),
]
bad = 0
for name, v, unit, ok in checks:
    bad += not ok
    print(f"{'OK  ' if ok else 'FIX '} {name:22s} {v:6.2f}{unit}")
print("gaps > 0.6 s:", ", ".join(f"{g:.2f}s before {k} (at {s:.1f})" for g, s, k in inner if g > 0.6) or "none")
print(f"runtime {runtime:.2f} s, {words} words; hook line: {L[spans[0][2]]['text']}")
sys.exit(1 if bad else 0)
