# Storyteller E: the house narrator (high-energy, steady)

This is the default narrator for every video since the Wojtek video. The user chose "full energetic" and asked for it to be kept steady.

It is our own synthetic voice: Chatterbox (MIT licence), conditioned on `reference.wav`, a clip we generated ourselves. It is not a clone of any real person or any commercial voice. Hear it in `sample.mp3`.

## Recipe

Run these from the video's `build/` folder. In `lines.src.json`, the narrator lines use the voice key `storyteller_c`. Every narrator line gets a mood:
- `sly`
- `warm`
- `amused`
- `proud`
- `deadpan`
- `neutral`
- `excited`

### 0. A new video (no camera timing yet)

- **Characters:** first voice them with Kokoro: `python3 voice.py <kokoro.onnx> <voices.bin> kid,inv`. `cbx_voice3.py` then uses each Kokoro take (`audio/vo/<key>.wav`) as that character's timbre reference.
- **Name variants:** put the names that speech-to-text mishears in `build/aliases.json`, for example `{"hwang": "huang", "kooda": "cuda"}`. Both `adopt_steady.py` and `voice_qa.py` read it.
- **Spoken text:** respell for the voice with `{"say": ...}`. Don't write dotted abbreviations right before a `...` beat (write "Open AI..." and not "Open A.I...."), because the beat splitter cuts on three dots.
- **Timing:** with no `events.json`, `adopt_steady.py` writes one from the natural line lengths, 0.17 s apart, and the animation is built to those times.

### 1. Five takes per line

The model loads in about 50 s, then each take needs about 1 minute on CPU. Run at most 3 jobs in parallel: each holds about 4 GB, and a 4th job is silently killed for lack of memory (its log just stops). `HF_HUB_OFFLINE=1` is required, because the online load hangs.

```
export HF_HUB_OFFLINE=1 CBX_REF=/abs/path/videos/_voice/storyteller-e/reference.wav
CBX_TAG=st8 <cbx venv>/bin/python ../../_voice/storyteller-e/cbx_voice3.py . <takes> n1,n2,... 1,2,3 0.7 0.5 0.8
CBX_TAG=st6 <cbx venv>/bin/python ../../_voice/storyteller-e/cbx_voice3.py . <takes> n1,n2,... 4,5 0.7 0.5 0.65
```

The settings are exaggeration 0.7, cfg 0.5, and temperature 0.8 for three seeds plus 0.65 for two seeds. Takes are written with headroom (peak 0.89, 24-bit), so they never clip.

### 2. Pick and adopt (natural audio only)

```
python3 ../../_voice/storyteller-e/adopt_steady.py . <takes> st --dry
python3 ../../_voice/storyteller-e/adopt_steady.py . <takes> st
```

**House rule: never time-stretch or pitch-shift the voice** (no rubberband, no atempo). The Jensen video sounded robotic because every line was stretched to 1.15× and shifted by up to 2.5 semitones. That must never happen again.
- **Length comes from the script.** Natural Storyteller E reads at about 2.6 words per second, so a 60–65 s video is about 160–170 words.
- **A steady pitch comes from choosing takes, not shifting them.** A narrator take must be within 1.5 semitones of the narration's natural centre (the median of all takes). If a line has none, voice more seeds; the script stops and lists those lines.
- **A take is accepted only if:**
  - every word is right;
  - the first word isn't swallowed (at least 0.1 s);
  - it has no clipping;
  - when the camera is already timed, it fits its slot as recorded.
- **The only edits:**
  - silence trimmed at both ends;
  - inner silences (never speech) cut to 0.35 s;
  - a murmur after the last word removed;
  - one gain per line (speech RMS 0.1, never hotter) and a −1 dBFS safety limiter;
  - 10 ms fades.

### 3. Check

```
python3 ../../_voice/storyteller-e/steady.py audio/vo/n*.wav
python3 voice_qa.py
```

The targets are:
- 0 clipped samples;
- crackle mostly under 10;
- narrator lines within about 1.5 semitones of each other, natural and never shifted;
- every line OK.

For the energetic narrator, a `voice_qa` "PITCH thin" warning at 190–195 Hz is acceptable.
