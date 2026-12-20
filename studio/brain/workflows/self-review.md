---
description: The quality gate — run every check, look at the frames, compare against every house rule and the mistakes log before delivering anything
---

# /self-review: the gate before every delivery

Run what applies to the current stage. Report each item as **PASS** (with its number) or **FIX** (with what you're doing about it). Don't deliver while any item says FIX, unless the creator must decide it (then say so).

## Voice (Stage 2 onwards)
- [ ] `python voice_qa.py` prints all OK. Homophones are noted.
- [ ] `tools/energy.py audio/vo`: the opening line has the highest punch (≥ 6.5 dB) and range (≥ 8 st). Otherwise the creator has been told, with the numbers.
- [ ] `tools/retention_check.py .`: first word at 0.0 s, gaps ≤ 0.6 s, tail ≤ 0.3 s, coverage ≥ 75 %.
- [ ] No time-stretch or pitch-shift anywhere. Grep for `atempo`, `rubberband` and `pitch`.
- [ ] The voice came from the creator, not from TTS.

## Visual (Stage 3 onwards)
- [ ] `check` at every 5th frame **and** at an offset: `0 problem frames` both times.
- [ ] A contact sheet of the whole timeline has been **opened and looked at**. For every caption:
  - the thing being said is visible, readable and in focus;
  - nothing is floating, clipping, washed out or blank;
  - hands touch what they hold, with the correct-side arm;
  - feet are planted;
  - tags and charts are readable, not clipped and not bloomed out.
- [ ] Frame 1:
  - the title is visible;
  - the hero is visible;
  - the camera is moving;
  - the caption is on;
  - it would stop a thumb.
- [ ] The last frame matches frame 1 (the loop).
- [ ] Joins are hidden in a flash or a dip; there are no hard cuts.
- [ ] The hero is `PRESETS.host` (episode 4 on) and faces the camera on "you".
- [ ] The worlds are vibrant: strong light, colour, dense props.
- [ ] There are no logos, brand colours, flags or recreations of a film or show.

## Audio and file (Stage 4)
- [ ] `audio.py` has soft piano only. Grep for `pluck`, `saw`, `square`, `hat`, `snare`, `clap`.
- [ ] Music low-passed at 4.5 kHz and ducked 70 %; SFX low-passed at 5 kHz.
- [ ] Measured **on the MP4**: −16 ±0.5 LUFS, true peak ≤ −2.0 dBFS.
- [ ] `ffprobe`: 1080×1920, 30 fps, the expected duration and frame count, AAC audio, under 100 MB.
- [ ] The final MP4's frames are on a contact sheet and have been looked at.

## Story and facts (every stage)
- [ ] Every number is true and sourced in `script.md`. Speculation is labelled.
- [ ] No invented quotes, no copied reference wording.
- [ ] A new "wait, what?" every 4–5 s; a true twist at about 70 %; the last line loops into the first.

## Process
- [ ] `STAGES.md`, `videos/WHAT-IF.md` and `docs/STATUS.md` are updated.
- [ ] If it's a video: `publish.md` is written and will be pasted in the reply.
- [ ] Every mistake found in this review has been added to `.agents/rules/40-mistakes-log.md`.
- [ ] The reply says what was verified (with numbers) and anything imperfect. It does not say "perfect".
