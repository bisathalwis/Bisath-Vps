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
- **Timing:** with no `events.json`, `adopt_steady.py` keeps the takes' natural speed. It then writes `events.json` with the lines back to back, 0.17 s apart, and the animation is built to those times.

### 1. Five takes per line

The model loads in about 50 s, then each take needs about 1 minute on CPU. `HF_HUB_OFFLINE=1` is required, because the online load hangs.

```
export HF_HUB_OFFLINE=1 CBX_REF=/abs/path/videos/_voice/storyteller-e/reference.wav
CBX_TAG=st8 <cbx venv>/bin/python ../../_voice/storyteller-e/cbx_voice3.py . <takes> n1,n2,... 1,2,3 0.7 0.5 0.8
CBX_TAG=st6 <cbx venv>/bin/python ../../_voice/storyteller-e/cbx_voice3.py . <takes> n1,n2,... 4,5 0.7 0.5 0.65
```

The settings are exaggeration 0.7, cfg 0.5, and temperature 0.8 for three seeds plus 0.65 for two seeds. Takes are written with headroom (peak 0.89, 24-bit), so they never clip.

### 2. Pick and adopt

```
python3 ../../_voice/storyteller-e/adopt_steady.py . <takes> st --dry
python3 ../../_voice/storyteller-e/adopt_steady.py . <takes> st
```

A take is only accepted if it meets all of these:
- every word is right;
- it fits its slot with a tempo of 1.18 or less;
- it has no clipping;
- it is within 3 semitones of the narrator pitch.

The score is real intonation (pitch movement up to 2 semitones; range capped at 11 semitones) divided by the rate of cracks and crackle.

Processing is one rubberband pass (formants preserved), then:
- one fixed pitch of 180 Hz;
- speech RMS of 0.1, which is **never hotter**, because a hot level plus a limiter is exactly the crackle the user heard;
- a −1 dBFS limiter for rare peaks;
- inner silences capped at 0.48 s;
- trailing murmurs trimmed;
- 15 ms fades at each end, because rubberband leaves a click.

Caption word timings are mapped onto the exact script words.

### 3. Check

```
python3 ../../_voice/storyteller-e/steady.py audio/vo/n*.wav
python3 voice_qa.py
```

The targets are:
- 0 clipped samples;
- crackle mostly under 10;
- narrator pitch around 165–190 Hz;
- every line OK.

For the energetic narrator, a `voice_qa` "PITCH thin" warning at 190–195 Hz is acceptable.
