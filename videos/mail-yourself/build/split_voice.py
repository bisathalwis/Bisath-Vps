"""Stage 2: turn your ElevenLabs take into the 15 script lines, with the dead air cut out.

What it does (house rule: the voice is never pitch-shifted; speed is changed ONLY because the creator asked, for episode 8;
episodes 10-11 keep every line at its recorded speed in version A: FMIN = FMAX = 1):
  - finds each line in the take from the speech-to-text word times (audio/vo/whisper_words.json);
  - cuts the silent middle out of long pauses, but only where the audio really is silent (energy below -36 dB of the
    take's loud speech; blips under 30 ms don't count), with 6 ms fades at every splice so there are no clicks:
      pause after a full stop / ? / !   -> at most 0.24 s
      pause after a comma in a list      -> at most 0.15 s
      any other pause inside a line      -> at most 0.20 s
  - trims each line to its speech (+0.02 s before, +0.08 s after), one gain per line, a -1 dBFS safety limiter;
  - evens out the speed, line by line: each line's speaking rate (syllables per second of speech, not counting
    pauses of 0.15 s or more) is brought to RATE by a pitch- and formant-preserving rubberband stretch, limited to
    FMIN..FMAX (per-line caps in FCAP) so no line sounds processed;
  - places the lines back to back (events.json), with a short beat between lines;
  - writes lines.json (word times for the captions, mouth envelope at 60 fps) and ../voice/full.mp3 to listen to.
Usage: python3 split_voice.py
"""
import json
import os
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

HERE = Path(__file__).parent
VO = HERE / "audio" / "vo"
SRC = HERE.parent / "voice" / "elevenlabs-original.wav"

LINES = {
    "n0": "I'm not flying to Grandma's. I'm mailing myself. Genius.",
    "n1": "A stamp costs way less than a plane ticket.",
    "n2": "Parcels even fly... in the cargo hold.",
    "n3": "No security line. No middle seat.",
    "n4": "Problem one: the weight limit is seventy pounds. I'm... not.",
    "n5": "Problem two: the sorting centre.",
    "n6": "Conveyor belts, chutes... and nobody reads \"this side up.\"",
    "n7": "Problem three: it's not express. Two to five days. In a box.",
    "n8": "And people aren't on the list of mailable things. I checked.",
    "n9": "Wait. Has anyone ever actually mailed a person?",
    "n10": "Plot twist: yes. America, 1913.",
    "n11": "Parents mailed their baby to Grandma. Fifteen cents.",
    "n12": "A year later, a little girl rode the mail train with stamps on her coat.",
    "n13": "Then the post office banned it.",
    "n14": "Still genius. So, Grandma's...",
}
# where each line starts in the take (the first word's time from speech-to-text; n0 starts after a laugh)
STARTS = {"n0": 1.03, "n1": 7.10, "n2": 10.58, "n3": 14.98, "n4": 18.00, "n5": 23.56, "n6": 25.90, "n7": 30.70, "n8": 36.60,
          "n9": 40.72, "n10": 44.36, "n11": 48.80, "n12": 52.60, "n13": 56.86, "n14": 59.22}
# the beat between one line's file and the next (each file already has 0.02 s before and 0.08 s after its speech)
BEAT = {"n1": 0.08, "n2": 0.06, "n3": 0.06, "n4": 0.08, "n5": 0.10, "n6": 0.06, "n7": 0.08, "n8": 0.08, "n9": 0.10,
        "n10": 0.10, "n11": 0.08, "n12": 0.08, "n13": 0.08, "n14": 0.10}
TAIL = 0.2                      # after the last line, then the video loops
DROP = set()                    # nothing cut: every scripted line is kept
# comic and dramatic beats keep a longer pause than the default caps: (line, word before the pause) -> max pause (s)
PAUSE = {("n0", "myself."): 0.28, ("n4", "pounds."): 0.40, ("n4", "I'm"): 0.30, ("n6", "chutes,"): 0.24, ("n7", "days,"): 0.26,
         ("n8", "things."): 0.24, ("n9", "Wait,"): 0.30, ("n10", "yes."): 0.22, ("n11", "grandma."): 0.26, ("n14", "genius."): 0.30}
# not in the script, cut out (times in the take): a laugh before the first line ("Haha"), and an ad-lib "Smooth sailing,"
# before "No security line"
TAGS_SPOKEN = [(0.0, 1.0), (13.62, 14.60)]
# speech-to-text started "I'm" inside the breath after the laugh; the word really starts at 1.03 s (from the energy)
WSTART = {("I'm", 0.72): 1.03}

# one steady speaking rate for every line (syllables per second of speech); stretch limits so nothing sounds robotic
RATE, FMIN, FMAX = 5.0, 1.0, 1.0      # A (natural): no stretch
if os.environ.get("EVEN"):              # B (even speed, the creator asked): gentle limits so it never sounds processed
    RATE, FMIN, FMAX = 4.8, 0.92, 1.2
FCAP = {}
NUMW = {"1913": "nineteen thirteen"}
# episode 10: the phase-vocoder (rubberband) sounded robotic at x1.35, so speech uses WSOLA (ffmpeg atempo): it moves
# whole pitch periods instead of resynthesising phases, which keeps a voice natural at small changes
import os
ENGINE = os.environ.get("ENGINE", "atempo")
RB = ("rubberband=tempo={f:.4f}:pitch=1:transients=crisp:detector=compound:phase=laminar:window=standard:"
      "smoothing=off:formant=preserved:pitchq=quality")


def syllables(text):
    import re
    n = 0
    for w in text.split():
        w = re.sub(r"[^a-z']", "", NUMW.get(w.strip(".,!?:…"), w).lower())
        if not w:
            continue
        k = len(re.findall(r"[aeiouy]+", w))
        if w.endswith("e") and not w.endswith(("le", "ee")) and k > 1:
            k -= 1
        if w.endswith("es") and k > 1 and not w.endswith(("ses", "zes", "ches")):
            k -= 1
        n += max(1, k)
    return n


def speech_time(y, sr):
    """seconds of actual speech: 10 ms frames above -30 dB of the line level; gaps under 0.15 s count as speech"""
    hop = int(0.01 * sr)
    n = len(y) // hop
    on = np.sqrt((y[: n * hop].reshape(n, hop) ** 2).mean(1)) > 0.12 * 10 ** (-30 / 20)
    idx = np.where(on)[0]
    v = np.zeros(n, bool)
    for a, b in zip(idx[:-1], idx[1:]):
        v[a] = True
        if b - a <= 15:
            v[a:b] = True
    if len(idx):
        v[idx[-1]] = True
    return v.sum() * 0.01


def stretch(y, sr, f):
    """tempo x f with the pitch and formants kept (ffmpeg rubberband); a 50 ms pad each side keeps the edges clean"""
    if abs(f - 1) < 0.02:
        return y
    pad = int(0.05 * sr)
    a, b = HERE / "audio" / "_in.wav", HERE / "audio" / "_out.wav"
    sf.write(str(a), np.concatenate([np.zeros(pad), y, np.zeros(pad)]), sr, subtype="FLOAT")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(a), "-af", (f"atempo={f:.4f}" if ENGINE == "atempo" else RB.format(f=f)), "-ar", str(sr),
                    "-c:a", "pcm_f32le", str(b)], check=True)
    z, _ = sf.read(str(b))
    a.unlink(); b.unlink()
    p2 = int(round(pad / f))
    return z[p2: p2 + int(round(len(y) / f))]


# caption times read off the audio where speech-to-text bunched two words onto one instant (times in the cut line)
WORD_AT = {("n4", "Problem"): (0.03, 0.26), ("n4", "one:"): (0.27, 0.56), ("n7", "Problem"): (0.02, 0.27), ("n7", "three:"): (0.3, 0.58),
           ("n8", "And"): (0.0, 0.12), ("n8", "people"): (0.22, 0.51), ("n11", "Parents"): (0.02, 0.29), ("n11", "mailed"): (0.31, 0.46)}
# the hook is the most energetic part: it sits a little louder than the other lines (gain only)
LOUD = {"n0": 1.5}


def fix_words(W):
    """speech-to-text tokens -> one token per script word: drop the cut-out sounds, join "six" "-story" and "8" "-inch",
    and split "3000", "6000" and ".4" (point four) into two words, each taking half the time"""
    W = [w for w in W if not any(a0 <= (w[1] + w[2]) / 2 < a1 for a0, a1 in TAGS_SPOKEN)]   # the word's middle inside a cut
    out = []
    for w in W:
        if w[0].startswith("-") and out:
            out[-1] = [out[-1][0] + w[0], out[-1][1], w[2], min(out[-1][3], w[3])]
        elif w[0] == ".4" or w[0].strip(".,") in ("3000", "6000"):
            m = round((w[1] + w[2]) / 2, 2)
            out += [[w[0] + "_a", w[1], m, w[3]], [w[0] + "_b", m, w[2], w[3]]]
        else:
            out.append(list(w))
    return out


x, sr = sf.read(str(SRC))
if x.ndim > 1:
    x = x.mean(axis=1)
hop = int(0.005 * sr)
fr = np.sqrt(np.convolve(x ** 2, np.ones(hop * 2) / (hop * 2), "same"))[::hop]
loud = np.percentile(fr[fr > 1e-4], 95)
silent = fr < loud * 10 ** (-36 / 20)
# breaths inside a comic pause count as part of the pause, so the cap trims them with it (times in the take)
BREATHS = list(TAGS_SPOKEN)
for b0, b1 in BREATHS:
    silent[int(b0 * sr / hop): int(b1 * sr / hop)] = True
W = fix_words([[w[0], WSTART.get((w[0], w[1]), w[1]), *w[2:]] for w in json.loads((VO / "whisper_words.json").read_text())])


def is_silent(a, b):
    return bool(silent[int(a * sr / hop): max(int(a * sr / hop) + 1, int(b * sr / hop))].all())


def silent_runs(a, b):
    """every silent stretch between a and b; blips shorter than 30 ms inside a pause don't break it"""
    i0, i1 = int(a * sr / hop), int(b * sr / hop)
    m = silent[i0:i1].copy()
    k, n = 0, len(m)
    while k < n:                                             # fill short non-silent blips
        if not m[k]:
            j = k
            while j < n and not m[j]:
                j += 1
            if j - k < 6 and k > 0 and j < n:
                m[k:j] = True
            k = j
        else:
            k += 1
    runs, k = [], 0
    while k < n:
        if m[k]:
            j = k
            while j < n and m[j]:
                j += 1
            runs.append(((i0 + k) * hop / sr, (i0 + j) * hop / sr))
            k = j
        else:
            k += 1
    return runs


def silent_run(a, b):
    """the longest truly silent stretch between times a and b"""
    i0, i1 = int(a * sr / hop), int(b * sr / hop)
    best, cur = (0, 0), None
    for i in range(i0, i1):
        if silent[i] and cur is None:
            cur = i
        if (not silent[i] or i == i1 - 1) and cur is not None:
            j = i if not silent[i] else i + 1
            if j - cur > best[1] - best[0]:
                best = (cur, j)
            cur = None
    return best[0] * hop / sr, best[1] * hop / sr


allk = list(LINES)
bounds = {k: (STARTS[k], STARTS[allk[i + 1]] if i + 1 < len(allk) else len(x) / sr) for i, k in enumerate(allk)}
keys = [k for k in allk if k not in DROP]
fade = int(0.006 * sr)
out, events, report, t_at = {}, {}, {}, 0.0
lines_json = json.loads((VO / "lines.json").read_text()) if (VO / "lines.json").exists() else {}
for i, k in enumerate(keys):
    a, b = bounds[k]
    ws = [w for w in W if a - 0.05 <= w[1] < b - 0.05]
    s0, s1 = ws[0][1], ws[-1][2]
    # the line's own edges: from just before its first word to just after its last word, on real silence
    s0 = max(0.0, s0 - 0.02)
    for _ in range(40):                                      # never clip a soft onset: back up while it isn't silent
        if s0 <= max(0.0, a - 0.25) or is_silent(s0 - 0.005, s0):
            break
        s0 -= 0.005
    e1 = s1 + 0.08
    for _ in range(200):                                     # ...or a trailing decay, or a last word speech-to-text cut short
        if e1 >= b - 0.05 or is_silent(e1, e1 + 0.12):
            break
        e1 += 0.005
    keep = []                    # kept (start, end) pieces of the take, in seconds
    cur = s0
    cuts = 0.0
    for r0, r1 in silent_runs(s0 + 0.05, e1 - 0.05):
        prev = [w for w in ws if w[1] < r0]
        word = prev[-1][0] if prev else ""
        cap = PAUSE.get((k, word), 0.24 if word[-1:] in ".?!" else 0.20)
        if r1 - r0 <= cap:
            continue
        m0, m1 = r0 + cap / 2, r1 - cap / 2          # cut the middle, keep the edges of the pause
        keep.append((cur, m0))
        cur = m1
        cuts += m1 - m0
    keep.append((cur, e1))
    pieces, words, tmap = [], [], []
    acc = 0.0
    for p0, p1 in keep:
        seg = x[int(p0 * sr): int(p1 * sr)].copy()
        seg[:fade] *= np.linspace(0, 1, fade)
        seg[-fade:] *= np.linspace(1, 0, fade)
        pieces.append(seg)
        tmap.append((p0, p1, acc))
        acc += len(seg) / sr

    def mapt(tt):
        for p0, p1, off in tmap:
            if tt <= p1:
                return round(off + max(0.0, tt - p0), 2)
        return round(acc, 2)

    y = np.concatenate(pieces)
    voiced = y[np.abs(y) > 0.02]
    g = 0.12 / max(1e-9, np.sqrt(np.mean(voiced ** 2)))     # one gain per line
    g *= 10 ** (LOUD.get(k, 0.0) / 20)
    y = y * g
    rate0 = syllables(LINES[k]) / max(0.1, speech_time(y, sr))
    f = float(np.clip(RATE / rate0, FMIN, min(FMAX, FCAP.get(k, FMAX))))
    y = stretch(y, sr, f)
    rate1 = syllables(LINES[k]) / max(0.1, speech_time(y, sr))
    pk = np.abs(y).max()
    lim = 10 ** (-1 / 20)
    if pk > lim:                                             # a simple look-ahead-free safety limit (rarely touched)
        y = np.sign(y) * np.where(np.abs(y) > lim * 0.9, lim * 0.9 + (lim * 0.1) * np.tanh((np.abs(y) - lim * 0.9) / (lim * 0.1)), np.abs(y))
    sf.write(str(VO / f"{k}.wav"), y, sr, subtype="PCM_16")
    # caption words: the script's own spelling, timed from the take
    script_words = LINES[k].split()
    tw = [(w[0], mapt(w[1]), mapt(w[2])) for w in ws]
    assert len(tw) == len(script_words), (k, [w[0] for w in tw], script_words)
    words = [[sw, round(st / f, 2), round(en / f, 2)] for sw, (_, st, en) in zip(script_words, tw)]
    words = [[sw, *((round(WORD_AT[(k, sw)][0] / f, 2), round(WORD_AT[(k, sw)][1] / f, 2)) if (k, sw) in WORD_AT else (st, en))] for sw, st, en in words]  # WORD_AT is in unstretched line time
    env_n = int(round(len(y) / sr * 60))
    hop60 = sr / 60
    env = [float(np.sqrt(np.mean(y[int(j * hop60): int((j + 1) * hop60)] ** 2))) for j in range(env_n)]
    mx = max(1e-9, np.percentile(env, 95))
    env = [round(min(1.0, v / mx), 2) for v in env]
    lines_json[k] = {"voice": "elevenlabs_user", "engine": "elevenlabs (your recording)", "gain_db": round(20 * np.log10(g), 1),
                     "text": LINES[k], "duration": round(len(y) / sr, 2), "words": words, "env": env,
                     "tempo": round(f, 3), "rate_before": round(rate0, 2), "rate_after": round(rate1, 2)}
    if i:
        t_at += BEAT[k]
    events[k] = round(t_at, 2)
    t_at += len(y) / sr
    report[k] = (round(e1 - s0, 2), round(len(y) / sr, 2), round(cuts, 2), round(20 * np.log10(g), 1), f, rate0, rate1)
    out[k] = y

for k in DROP:
    lines_json.pop(k, None)
(VO / "lines.json").write_text(json.dumps(lines_json, indent=1))
ev_path = HERE / "events.json"
ev = json.loads(ev_path.read_text()) if ev_path.exists() else {}
ev.update({"vo": events, "captioned": keys, "scene_end": round(t_at + TAIL, 2), "loop": True})
ev_path.write_text(json.dumps(ev, indent=1))
# the voice alone, placed where each line sits in the video
full = np.zeros(int(round((t_at + TAIL) * sr)))
for k in keys:
    j = int(round(events[k] * sr))
    full[j: j + len(out[k])] += out[k]
tmp = HERE / "audio" / "_full.wav"
sf.write(str(tmp), full, sr, subtype="PCM_16")
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(tmp), "-b:a", "160k", str(HERE.parent / "voice" / os.environ.get("OUT", "full.mp3"))], check=True)
tmp.unlink()
print("line  raw(s)  cut(s)  removed  gain(dB)  tempo  syl/s before -> after  starts")
for k in keys:
    r = report[k]
    print(f"{k:4}  {r[0]:5.2f}   {r[1]:5.2f}   {r[2]:5.2f}   {r[3]:+5.1f}   x{r[4]:.2f}   {r[5]:4.2f} -> {r[6]:4.2f}      {events[k]:5.2f}")
r1 = np.array([report[k][6] for k in keys])
print(f"speaking rate after: median {np.median(r1):.2f}, spread (p10-p90) {np.percentile(r1, 10):.2f}-{np.percentile(r1, 90):.2f} syl/s")
print(f"total {t_at + TAIL:.2f} s (raw take {len(x) / sr:.2f} s)")
