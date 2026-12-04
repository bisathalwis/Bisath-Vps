"""Voice every line in lines.src.json with Kokoro (offline) -> audio/vo/<key>.wav + audio/vo/lines.json.

v3 (more natural): whole sentences are voiced in ONE pass so the intonation flows from sentence to sentence;
the only stitched pause is the written "..." beat. No resampled pitch lifts (they made voices sound processed):
moods change only speed and loudness. Added moods "warm" and "amused".

v2 notes, still true where not replaced above:
  * CASTING   natural mid-pitch voices (narrator am_fenrir ~145 Hz). Never am_onyx: too deep and flat.
  * SPEED     natural speed ~1.05-1.12. Pace comes from a tight script, not from speeding the voice up (1.2+ slurs words).
  * PAUSES    each phrase is voiced on its own and joined with exact gaps:
                "..." -> 0.36 s of silence (the dramatic beat), sentence end -> 0.24 s, ":" -> 0.18 s, measured
                so every voice gets the same beat; silences inside a phrase are capped at 0.26 s. Commas stay inside a phrase.
  * EMOTION   optional mood per line: lines.src.json entry [voice, text, {"mood": "angry"}].
              A mood sets speed, loudness and a small pitch lift (<= 1 semitone, formant-safe).
  * NO ERRORS every phrase is transcribed (faster-whisper) and compared with the script; a take with a wrong,
              missing or extra word is re-voiced with a slightly different speed, then the whole joined line is checked again (5 tries).
  * CAPTIONS  word timestamps of the final audio are saved in lines.json ("words": [[word, start, end], ...]) so
              captions land exactly on the spoken word, and a 60 Hz mouth envelope ("env") drives the 2D puppets.
Spoken text can differ from the caption: write {"say": "..."} in the options to respell for the TTS only.
Usage: python3 voice.py <kokoro-v1.0.onnx> <voices-v1.0.bin> [key1,key2,...]
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = Path(__file__).parent
SRC = json.loads((HERE / "lines.src.json").read_text())
OUT = HERE / "audio" / "vo"
OUT.mkdir(parents=True, exist_ok=True)
ONLY = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None

# Blended voices: Kokoro voices are style vectors, so a weighted mix gives a new, original voice.
# "storyteller_*" are confident, warm, slightly deep American narrators (~120 Hz) in the faceless-YouTube style.
BLENDS = {
    "storyteller_d": {"am_fenrir": 0.5, "am_onyx": 0.25, "am_michael": 0.25},   # warm, a little gravel, most lively
    "storyteller_c": {"am_michael": 0.5, "am_echo": 0.3, "am_fenrir": 0.2},     # smooth and calm  <- DEFAULT NARRATOR (user pick)
    "storyteller_g": {"am_echo": 0.5, "am_liam": 0.5},                          # bright, very expressive
    "storyteller_b": {"am_adam": 0.5, "am_michael": 0.5},                       # steady, even documentary read
}
BASE_SPEED = {"storyteller_d": 0.98, "storyteller_c": 1.08, "storyteller_g": 0.98, "storyteller_b": 0.98, "am_fenrir": 1.0, "am_michael": 1.06, "am_puck": 1.06, "am_liam": 1.05, "bm_george": 1.05, "bm_fable": 1.05, "af_heart": 1.05, "af_bella": 1.05}
#        speed x, gain dB, pitch semitones
MOODS = {
    "neutral": (1.00, 0.0, 0.0), "excited": (1.06, 1.0, 0.6), "angry": (1.04, 2.0, 0.8), "shocked": (0.88, 1.5, 1.0),
    "panic": (1.12, 2.0, 1.0), "deadpan": (0.96, -1.0, -0.3), "sly": (0.98, -0.5, 0.0), "sad": (0.92, -1.5, -0.6), "warm": (0.97, 0.0, 0.0), "amused": (1.02, 0.5, 0.0),
    "whisper": (0.96, -4.0, 0.0), "proud": (1.0, 1.0, 0.3), "laugh": (1.05, 1.5, 0.8),
}
# TOTAL silence heard between phrases (each voice's own edge silence is measured and counted in)
GAP = {"...": 0.36, ".": 0.24, "!": 0.24, "?": 0.26, ":": 0.18, "end": 0.0}
MAX_INNER = 0.26  # longest silence allowed INSIDE a phrase (Kokoro sometimes leaves 0.4 s at a comma)
SR = 24000
NATURAL = True  # v3


def phrases(text):
    """v3: split ONLY at the written '...' beat. Sentences stay together in one pass, so Kokoro carries the
    intonation across them like a real reader (stitching every sentence separately made each one sound isolated)."""
    parts = [p.strip() for p in re.split(r"\.\.\.|…", text)]
    parts = [p for p in parts if p]
    out = [[p, GAP["..."]] for p in parts]
    out[-1][1] = 0.0
    return out


def tts_text(p):
    # "?!" confuses Kokoro (it swallowed "Bats?!" as "But"): keep the energy with "!" and let the mood carry the question
    p = p.replace("?!", "!").replace("!?", "!")
    return p


def trim(x, rel=0.004, head=0.04, tail=0.07):
    """cut silence only. The threshold is relative to the peak and very low, with generous padding: soft word
    endings ('s', 't', 'f') are 30-90 ms of quiet hiss, and a harder trim turned 'bats' into 'but'."""
    idx = np.where(np.abs(x) > rel * np.abs(x).max())[0]
    if not len(idx):
        return x
    y = x[max(0, idx[0] - int(head * SR)): min(len(x), idx[-1] + int(tail * SR))].copy()
    f = int(0.01 * SR)
    y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y


def pitch_shift(x, st):
    """small pitch lift by resampling (duration shrinks a little; the speed table already allows for it)."""
    if NATURAL or abs(st) < 0.05:  # v3: no resampled pitch lift
        return x
    r = 2 ** (st / 12)
    return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)


HOMO = {"two": "2", "ii": "2", "hah": "ha", "huh": "ha", "whos": "whose", "1000": "thousand", "100": "hundred", "a100": "hundred", "there": "their", "theyre": "their", "ok": "okay", "one": "won", "its": "it"}


NAMES = {"vojtek": "wojtek", "voytech": "wojtek", "voightech": "wojtek", "voytek": "wojtek", "voitek": "wojtek", "voitech": "wojtek", "wojtech": "wojtek", "boytek": "wojtek", "voitec": "wojtek", "voytec": "wojtek", "voytek": "wojtek"}
YEARS = {"1942": "nineteen forty two", "1944": "nineteen forty four", "1947": "nineteen forty seven", "1963": "nineteen sixty three"}


def a_num(tokens):
    """'a hundred' is written '100' by speech-to-text: drop the 'a' before hundred/thousand in the script words."""
    return [w for i, w in enumerate(tokens) if not (w == "a" and i + 1 < len(tokens) and tokens[i + 1] in ("hundred", "thousand"))]


def norm(w):
    """compare words the way a listener would: case, punctuation, possessive 's and plural s don't count."""
    w = w.lower().replace("’", "'")
    w = re.sub(r"[^a-z0-9']", "", w)
    w = HOMO.get(w.replace("'", ""), w.replace("'", ""))
    w = NAMES.get(w, w)
    # speech-to-text can't tell "bats", "bat's" and "Japan's"/"Japan" apart: ignore a final s on longer words
    return w[:-1] if len(w) > 3 and w.endswith("s") and not w.endswith("ss") else w


def words_of(s):
    s = s.replace("Voy-tek", "Wojtek")  # TTS respelling of the name -> the caption spelling
    s = " ".join(YEARS.get(re.sub(r"[^0-9]", "", w), w) if re.sub(r"[^0-9]", "", w) in YEARS else w for w in s.split())
    return [norm(w) for w in re.split(r"[\s-]+", s) if norm(w)]


def heard_words(heard):
    return words_of(" ".join(w[0] for w in heard))


def score(ref, hyp):
    """edit distance on words, with compound words ('firebomb' = 'fire bomb') forgiven."""
    if "".join(ref) == "".join(hyp):
        return 0
    R, H = len(ref), len(hyp)
    d = np.zeros((R + 1, H + 1), int)
    d[:, 0] = range(R + 1); d[0, :] = range(H + 1)
    for i in range(1, R + 1):
        for j in range(1, H + 1):
            d[i, j] = min(d[i - 1, j] + 1, d[i, j - 1] + 1, d[i - 1, j - 1] + (ref[i - 1] != hyp[j - 1]))
    return int(d[R, H])


from faster_whisper import WhisperModel  # noqa: E402

asr = WhisperModel("base.en", device="cpu", compute_type="int8")
kok = Kokoro(sys.argv[1], sys.argv[2])


def style_of(voice):
    """a Kokoro voice name, a BLENDS preset, or an inline mix 'am_fenrir:0.5+am_michael:0.5'."""
    if voice in BLENDS:
        mix = BLENDS[voice]
    elif ":" in voice:
        mix = {n: float(w) for n, w in (part.split(":") for part in voice.split("+"))}
    else:
        return voice
    tot = sum(mix.values())
    return sum(w / tot * kok.get_voice_style(n) for n, w in mix.items())


def transcribe(x):
    a16 = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32)
    segs, _ = asr.transcribe(a16, word_timestamps=True, language="en", beam_size=5)
    return [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]


def voice_phrase(ph, voice, speed, st, lang, factors):
    """best take of one phrase: the first take that speech-to-text hears exactly, else the closest."""
    ref, best = a_num(words_of(ph)), None
    if len(ref) < 3:  # speech-to-text can't judge 1-2 words heard alone ("Bats?"): the whole-line check below does
        factors = factors[:1]
    for f in factors:
        x, sr = kok.create(tts_text(ph), voice=style_of(voice), speed=speed * f, lang=lang)
        assert sr == SR
        x = trim(pitch_shift(np.asarray(x, dtype=np.float64), st))
        heard = transcribe(x)
        sc = score(ref, heard_words(heard))
        if best is None or sc < best[0]:
            best = (sc, x)
        if sc == 0 or len(ref) < 3:
            break
    return (0 if len(ref) < 3 else best[0]), best[1]


def quiet_mask(x):
    h = int(0.01 * SR)
    fr = x[: len(x) // h * h].reshape(-1, h)
    return np.sqrt((fr ** 2).mean(1)) < np.abs(x).max() * 0.025, h


def tighten(x):
    """shorten any silence inside a phrase to MAX_INNER, so commas never turn into dead air."""
    q, h = quiet_mask(x)
    keep, run, out = int(MAX_INNER / 0.01), 0, []
    for i, qi in enumerate(q):
        run = run + 1 if qi else 0
        if not (qi and run > keep and i < len(q) - 1 and not q[i + 1:].all()):
            out.append(x[i * h:(i + 1) * h])
    out.append(x[len(q) * h:])
    return np.concatenate(out)


def edge_quiet(x, end):
    q, _ = quiet_mask(x)
    q = q[::-1] if end else q
    n = np.argmax(~q) if (~q).any() else len(q)
    return n * 0.01


def build_line(said, voice, speed, st, lang, attempt):
    """voice each phrase, join with the designed gaps, then check the WHOLE line by ear (speech-to-text).
    Lone phrases can pass on their own yet blur together in the line ('to bats' -> 'debats'), so the line is the test."""
    rot = [1.0, 0.97, 1.03, 0.94, 1.06, 0.91]
    factors = rot[attempt % len(rot):] + rot[:attempt % len(rot)]
    parts = []
    for ph, gap in phrases(said):
        _, x = voice_phrase(ph, voice, speed, st, lang, factors[:3])
        parts.append((tighten(x), gap))
    pieces = []
    for i, (x, gap) in enumerate(parts):
        pieces.append(x)
        if gap and i + 1 < len(parts):
            # top up to the designed total, counting the silence already at the end of this phrase and start of the next
            fill = gap - edge_quiet(x, True) - edge_quiet(parts[i + 1][0], False)
            pieces.append(np.zeros(int(max(0.04, fill) * SR)))
    y = np.concatenate(pieces)
    heard = transcribe(y)
    line_err = score(a_num(words_of(said)), heard_words(heard))
    return line_err, y, heard


report = json.loads((OUT / "lines.json").read_text()) if ONLY and (OUT / "lines.json").exists() else {}
bad = []
for key, entry in SRC.items():
    if ONLY and key not in ONLY:
        continue
    voice, text = entry[0], entry[1]
    opt = entry[2] if len(entry) > 2 else {}
    mood = opt.get("mood", "neutral")
    sp_x, gain_db, st = MOODS[mood]
    # the pitch lift is done by resampling, which also speeds speech up by 2^(st/12): take that back out of the speed
    speed = BASE_SPEED.get(voice, 1.06) * sp_x * opt.get("speed", 1.0) / (1 if NATURAL else 2 ** (st / 12))
    lang = "en-gb" if voice.startswith(("bm_", "bf_")) else "en-us"
    said = opt.get("say", text)
    best = None
    for attempt in range(5):
        err, y, heard = build_line(said, voice, speed, st, lang, attempt)
        if best is None or err < best[0]:
            best = (err, y, heard, attempt)
        if err == 0:
            break
    err, y, heard, attempt = best
    if err:
        bad.append(f"{key}: '{said}' heard as '{' '.join(w[0] for w in heard)}'")
    y = y / max(1e-9, np.abs(y).max()) * 0.9 * 10 ** (min(0, gain_db) / 20)
    sf.write(OUT / f"{key}.wav", y, SR, subtype="PCM_16")
    hop = SR // 60
    rms = np.sqrt(np.convolve(y ** 2, np.ones(hop) / hop, "same")[::hop])
    envl = np.clip(rms / max(1e-9, np.percentile(rms, 95)), 0, 1)
    report[key] = {"voice": voice, "text": text, "mood": mood, "gain_db": gain_db, "duration": round(len(y) / SR, 3),
                   "words": [[w, round(a, 3), round(b, 3)] for w, a, b in heard], "env": [round(float(e), 2) for e in envl]}
    print(f"{'OK ' if not err else 'ERR'} {key:5s} {len(y) / SR:5.2f}s  try {attempt + 1}  [{mood}] {text}")
(OUT / "lines.json").write_text(json.dumps(report, indent=1))
print(f"total speech {sum(r['duration'] for r in report.values()):.1f}s")
if bad:
    print("\nSTILL WRONG after 5 tries - rewrite the line or respell it with {\"say\": ...}:")
    for b in bad:
        print("  " + b)
    sys.exit(1)
