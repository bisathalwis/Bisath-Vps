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

## Visual (Stage 3 onwards — Rules 20, 21 & 22)
- [ ] Real ray-parity `contact()` check (NO stubbed `sink: []`, NO `noOcclude` on solid furniture/bedding/props): **`0` SINK, `0` FLOATS, `0` CLIP, `0` OCCL, `0` caption-overlap/off-frame `MISS`.**
- [ ] Live `focus = camera.position.distanceTo(focusTarget)` every frame (hero face & object razor-sharp, never hard-coded).
- [ ] **Foreground parallax**, **one strong motivated key light + real darks**, **extreme scale jumps** (wide → macro), and **dynamic camera/light shifts** — never a static talking-head stage.
- [ ] **House sets** follow Rule 22 (modern, realistic, minimalistic, cozy — oak slats, limewash plaster, honed stone/travertine, warm LED strips, matte-black fixtures, curated minimal decor).
- [ ] **11 cinematic words (Rule 21):** procedural multi-part props, displacement/PBR normals, GPU instancing, `4096` shadows, `PMREMGenerator` IBL, slope masking, volumetric light/vapor/steam, drifting dust motes, subtle bloom, deterministic secondary motion.
- [ ] **Texture barrier (`DefaultLoadingManager.onLoad`)** prevents Frame 1 from rendering with missing textures.
- [ ] A contact sheet / full still set has been **opened and looked at** (hands, fingers, face, feet, edges, pills cleanly outside hero bounds).
- [ ] **Frame 1:** visual contradiction mid-weirdness, hero clear below caption, camera moving, would stop a thumb.
- [ ] **Loop:** last frame matches frame 1 seamlessly.
- [ ] **Colab ready:** Linux `120000` `build/assets` symlink committed and pushed to GitHub.
- [ ] Joins are hidden in a whip, flash, or dark dip; no hard cuts.
- [ ] The hero is `PRESETS.host` (dark polo rich charcoal, not blown-out grey) and faces the camera on "you".
- [ ] No logos, brand colours, flags, or recreations of a film or show.

## Audio and file (Stage 4)
- [ ] Close-mic foley hits key actions + brief **quiet beat/silence drop** right before the biggest twist.
- [ ] Music/SFX stay cozy under the voice; measured **on the MP4**: −15 to −16 LUFS, true peak ≤ −1.5 dBFS.
- [ ] `ffprobe`: 1080×1920, 30 fps, expected duration and frame count, AAC 48 kHz stereo, under ~60 MB.
- [ ] Final MP4 frames extracted on contact sheets and **opened and looked at** (frame-by-frame audit for clipping, captions, focus, crop).

## Story, Curiosity, Likes & Comment Debate (every stage)
- [ ] Every number is true and sourced in `script.md`. Speculation is labelled.
- [ ] **Curiosity:** Frame 1 opens mid-contradiction; a new unpaid "wait, what?" loop opens every 4–6 s; proof is shown *physically* (not lectured); loop runs mid-motion into `n0`.
- [ ] **Likes:** one screenshot-worthy "Aha!" payoff frame; relatable everyday habit; identity-linked like line.
- [ ] **Comment debate:** built-in harmless tribe war (*Team A vs. B vs. C*) or myth-bust + **1 unspoken visual Easter egg** + pinned 1-line polarizing comment ready in `publish.md` (remind creator to reply with a playful counter-take on first 5–10 comments!).
- [ ] No invented quotes, no copied reference wording.

## Process
- [ ] `STAGES.md`, `videos/WHAT-IF.md` and `docs/STATUS.md` are updated.
- [ ] If it's a video: `publish.md` is written and will be pasted in the reply.
- [ ] Every mistake found in this review has been added to `.agents/rules/40-mistakes-log.md`.
- [ ] The reply says what was verified (with numbers) and anything imperfect. It does not say "perfect".
