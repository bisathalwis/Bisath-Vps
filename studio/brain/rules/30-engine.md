# The engine: files, commands and gotchas

Everything is code: Three.js in headless Chromium (Playwright with SwiftShader), plus Python (numpy, soundfile, Pillow, faster-whisper) and ffmpeg. The reference project is `videos/mosquito-rewire/` (episode 21). Start new episodes with `bash studio/new-episode.sh <slug> "<Title>"`, which copies it and shares the node modules and texture pack by symlink.

## Episode folder (`videos/<slug>/`)

| File | What it is |
|---|---|
| `STAGES.md` | The 4 stages and their status ("Approved" or "Waiting for your approval") |
| `script.md` | The lines, timing, on-screen plan, facts with sources, and 2 alternative stories |
| `voice.md` | The copy-paste voice script (plain and Eleven v3-tagged), plus the cut report after the take arrives |
| `voice/elevenlabs-original.wav` | The creator's raw take, kept as it came |
| `voice/full.mp3` | The cleaned voice track, to listen to |
| `camera-path.md` | The beat table: time, world, camera move, join |
| `storyboard.jpg` | One captioned still per beat |
| `<slug>.mp4` | The final video |
| `thumbnail.jpg` | The thumbnail |
| `publish.md` | The publish pack |

## Build folder (`videos/<slug>/build/`)

| File | Role | Per episode? |
|---|---|---|
| `lib/world.js` | **The story:** sets, props, characters' timelines, camera keys, tags, focus checks, title, comment prompt, grade | **Rewrite** |
| `lib/human.js` | 3D people: `makeHuman(preset)`, `PRESETS` (includes `host`), `EXPR`, `exprAt`, arm IK `solveIK` | Reuse, extend |
| `lib/core.js` | Maths: `v3`, `smooth`, `ramp`, `mulberry` (seeded RNG), `ballistic`, `hopTime`, `fallTime`, `landSquash`, `hermite`, textures, `mesh`, `noOcclude` | Reuse |
| `lib/zack.js` | **Zack-style camera, shaders & diagrams (Rule 23):** `crashZoom`, `macroDive`, `orbitReveal`, `scalePullback`, `camSpline`, `impactShake`, `makeStudioDome`, `makeFresnelGlowMat`, `makeOrganicSSSMat`, `applyCutaway`, `makeFlowArrow`, `makePulseTube`, `makeSwellingBump`, `makeStageLights` | Reuse |
| `lib/cinema36.js` | **36-video cinematic toolkit (Rule 26):** `dollyZoom`, `rackFocus`, `focalPunch`, `parallaxFrame`, `deadpanSnap`, `ghostPeel`, `explodedView`, `drawPhysicalWipe`, `makeAirflowRibbon`, `makeHighlightOutline`, `makeChiaroscuroPool`, `makeHorizonHazeLayers`, `makeStoryColorScript`, `makeColorCodedMat`, `makeBeveledBlock`, `makeLatheVessel`, `validateShotBeatSheet` | Reuse |
| `lib/cinematic.js` | **11 Cinematic Words toolkit (Rule 21):** `makeCinemaEnv` (PMREM IBL), `makeVolumetricShaft`, `makeDustMotes`, `makeVaporPlume` | Reuse |
| `lib/film.js` + `lib/water.js` | 32-pass GPU path-accumulating film renderer (Rule 18 & 28): true DOF, motion blur, optional HDR `velBlur` hook, soft shadows, AgX, bloom, planar/sky water | Reuse |
| `lib/vfx9.js` | **Rule 28 VFX-9 rendering suite:** `makeChamferBoxGeo`, `makeSculptedBlobGeo`, `makeOrganicLumenGeo`, `makeGPUInstancedField`, `makeAdvancedPBRMat`, `makePlanarReflector`, `makeParticleSim`, `makeSubsurfaceMat`, `makeVolumetricLight`, `makePerObjectMotionBlur` | Reuse |
| `lib/hosthd.js` | MakeHuman HD host (52 face shapes, strand hair, beard, layered eyes, SSS skin, `easyWrist`) | Reuse |
| `lib/rig.js` | **Rule 24 + 28 rig upgrade:** `solveArmIK` (Two-Bone Arm/Hand IK + clavicle lift), `solveFootIK`, `plantFeetOnGround`, `sampleGround`, `applyLookAt`, `springFilter`, `springSecondary`, `guardLimbClothCollision`, `updateRiggedHost` (`handTargets`) | Reuse |
| `lib/showerfx.js` | Realistic GLSL shower glass droplet trails, condensation mist & Fresnel sheen (`makeDropletGlassMat`) | Reuse |
| `lib/alive.js` | Natural + snappy acting: `idle`, `saccade`, `filterArms`, `actBeat`, `snapExpr`, `eyelineLead` | Reuse |
| `main.film.js` | Canonical movie-shot entry point (`film.js` + `hosthd.js` + `portal` joins + real ray-parity `contact()` + optional `W0.captionY`) | Copy to `main.js` for new episodes |
| `lib/town.js`, `lib/nature.js`, `lib/props.js` | The house kit (mint-and-coral house, car, mailbox, trees), grass, flowers, bushes, clouds, signs and fonts | Reuse, extend |
| `main.js` | Captions (word by word, from the real word times), the title card, the comment-prompt pill, camera smoothing, motion blur, grade, joins, `check()` | Reuse; rarely touch |
| `render.js` | `render <outDir> <frames> <workers>` and `check <out.json> <frames> <workers>`. Frames: `all`, `a-b`, `a-b:step`, `f1,f2` | Reuse |
| `snap.js` | `node snap.js page.html out.jpg` screenshots a look-test page (`turn.html`, `host.html`) | Reuse |
| `events.json` | `vo`: the start time of each line (s); `captioned`: the lines that get captions; `scene_end`: the duration; `loop: true` | Written by `split_voice.py` |
| `lines.src.json` | Script text per line key (`n0`, `n1`, …) for the QA | Edit |
| `aliases.json` | Speech-to-text spelling fixes for the QA ("kilometers" → "kilometres") | Edit |
| `split_voice.py` | Cuts the creator's take into lines: trims silences, one gain per line, places lines back to back, writes `audio/vo/*.wav`, `lines.json`, `events.json`, `../voice/full.mp3` | Edit `LINES`, `STARTS`, `BEAT`, `DROP` |
| `voice_qa.py` | Checks words, pauses, rushing, pitch, flatness and pace. Exit 1 = fix something | Reuse |
| `audio.py` | Piano score, SFX and mix. `python audio.py out.wav [gain]` | **Rewrite the cue list** per story; keep the helpers and the rules |
| `make_storyboard.py` | Builds `storyboard.jpg` from the beat stills | Edit the beat list |
| `make_thumbnail.py` | Builds the thumbnail from a clean still through the series template `videos/_thumbs/whatif_thumb.py` (grid-safe zones, asserted) | Edit the text, pill and tip |

## Commands (run them from the build folder unless noted)

```bash
python ../../../tools/transcribe.py .                       # word times of the take -> audio/vo/whisper_words.json
python split_voice.py && python voice_qa.py                 # cut the voice, then check it
python ../../../tools/energy.py audio/vo                    # energy per line (the opening line must be the punchiest)
python ../../../tools/retention_check.py .                  # pacing gate
python ../../../tools/cinematic_audit.py _work/sb           # Rule 26: contrast, detail, sat spread, dead holds & beat gaps
node render.js check _work/c.json 0-1300:5 4                # camera and focus checker (must say 0 problem frames)
node render.js render _work/sb 38,75,120 4                  # a few stills
python ../../../tools/sheet.py _work/sb _work/sheet.jpg 6   # contact sheet of whatever is in the folder
python ../../../tools/make_video.py ..                      # full render -> audio -> encode -> loudness fix -> probe
```

- **Thumbnail still:**
  ```bash
  CLEAN=1 CAMMOD="(window.__noTags = true, (t, c) => ({ pos: c.pos.clone().set(x, y, z), look: c.look.clone().set(x2, y2, z2), fov: 50, roll: 0 }))" node render.js render _work/th 38 1
  ```
  - `CLEAN=1` hides the title and captions.
  - `CAMMOD` overrides the camera.
  - `window.__noTags` hides the 3D pop-up tags.
- **On Windows PowerShell**, set the variables with `$env:CLEAN=1` before running node.

## How `world.js` works (copy its patterns)

- **`buildWorld(renderer, EVENTS)` returns:**
  ```
  { scene, camRaw(t) -> {pos, look, fov, roll}, update(t, camera) -> {subjects, focus},
    exposure(t), bloom:[threshold,strength,radius], vignette, grade(t), title, cta, hilite }
  ```
- **Sets.**
  - Each world is a group placed far apart (`O.P`, `O.C`, …), and only one is visible at a time.
  - **Joins** are `[{t, kind:'white'|'dark'}]`. The swap happens under the flash while the camera keeps moving in both sets.
- **Camera keys:** `[t, pos, look, fovDeg, rollDeg]`.
  - `pos` and `look` can be **functions of t** that track a moving subject (`fly(...)`, `Y(...)`).
  - Hermite with clamped tangents, then a Gaussian smoothing pass in `main.js` (never across a join), plus a handheld float, a zoom punch on story hits (`HITS`) and a shake on impacts.
- **Focus checks:** `fc(name, worldPoint, rootObject, t0, t1)` declares "this must be on screen, unblocked, and clear of the title and caption zones between t0 and t1". **Add one for every important thing the narration mentions.** `check` reports `MISS` when it fails.
- **Tags:**
  - `makeTag(text, width, {bg, px, sub})` makes a 3D pop-up label, billboarded to the camera, auto-fitted so the text never clips.
  - Colours are bright pills with a white outline.
- **Title:** `title: {lines, hi, hold, out}` is fully visible on frame 1 for the feed preview.
- **Comment prompt:** `cta: {lines, t0, t1}` runs during the last line and is gone before the loop point.
- **Loop:** the last 2–3 s run on a separate key list (`LK`, in loop time `t − DUR`) that ends exactly on frame 0's camera and pose.
- **The host:**
  - `makeHuman('host', seed)`;
  - expressions via `exprAt([[t, 'smile'], [t2, 'shock'], …], t)`;
  - arms via `arms: {L: {target, grip}, R: {fk…}}`;
  - looks at the camera on every "you".

## Engine gotchas (each one cost a re-render)

- **Arms.** The human's `'R'` arm sits at local +x. When the body faces +z, something on its −x side must be reached with **L**. Reaching across the body looks broken.
- **Additive or transparent shells** (atmosphere, light shafts, glow spheres) wash the frame out white when the camera is inside or near them. Fade them with camera distance.
- **Emissive intensity above about 1.5**, or a bright card under bloom, turns into a white blob. Draw charts on a **dark card** with white text.
- **Hermite overshoot.** A static key next to a fast tracking key flings the subject off-frame. Make neighbouring keys track the same subject.
- **9:16 is narrow:** about 29° wide at a 50° vertical FOV. Line subjects up in depth, or pull back.
- **Scale sanity.** When a body is scaled (a tidal bulge, a wave), check that it doesn't swallow the planet or the camera. Render a still.
- **Sign errors in focus points** (the wave was at −x but the focus point at +x). If `check` says MISS but the frame looks right, the focus point is wrong. Fix the point, not the camera.
- **Assembling `world.js` from pieces:** after any big edit, render ONE frame and read the console for `pageerror`. A missing helper (`pillAt`) failed silently until then.
- **A new episode can't render before its voice is cut.** `main.js` loads `audio/vo/lines.json` for the captions; a 404 shows up as `SyntaxError: … 'json' on 'Response'`. Run `split_voice.py` (Stage 2) first. For look tests before that, use `snap.js` with `turn.html` or `host.html`.
- **Hands:** `arms[s].hand` is an object (`{root, ...}`), not a mesh. Read a hand's world point with `hand.root.localToWorld(v3(0, -0.07, 0))`.
- **Women read as women** with two backward-compatible human options (episode 4): `hair.tail` (`'bun'`, `'pony'` or `'long'`) and `outfit.skirt` (an A-line skirt with a waistband). Old presets render unchanged.
- **Screen cards** (a phone chat, a list) must stay small, at about 0.45–0.6 scale and ny 0.38–0.42, with the camera's look point raised so the host's face sits near ndc y −0.1. A full-size card in the top half hides the face.
- **Rooms seen through an open wall** (a cutaway office) need their own floor, or the outdoor ground shows through. Group the cast along the camera's line of sight: a 9:16 frame is about 3 m wide at 6 m.
- **A host "teleport" between sets** happens while the camera whips away and the host is off-screen. Gate the host's arm poses with the same time switch.
- **Per-set bloom:** `bloom` may be a function of `t` (main.js accepts both), so white interiors (hospitals, labs) can use a high threshold and low strength.
- **Determinism:** no `Math.random()`, no `Date.now()`. Everything comes from `t` and `mulberry(seed)`.
- **Performance:** about 2 s per frame per worker in software rendering. A 43 s episode (1,301 frames) took about 45 min on 4 workers. Test with stills and `check`, never with full renders.

- **Characters sinking into seats, props or the ground** (episode 9, the sofa):
  - measure the body, don't guess: build furniture to the measured seated pose;
  - plant feet by raycasting the rendered terrain and adding the measured sole depth;
  - return `actors` from `update()`, so the contact test in `check` covers every frame.

## Audio facts

- **The voice is placed exactly as cut.** It is never stretched.
  - `load_vo` only upsamples by an integer factor (24 kHz to 48 kHz), which keeps pitch and timing exact.
- **Music:** soft piano helpers (felt piano, arpeggios, staccato, music box, a pad, a soft kick).
  - A new key or chord progression per episode, and a new colour per world.
  - Low-passed at 4.5 kHz, ducked 70 % under the voice.
- **SFX:** whooshes on camera whips, impacts on landings, a press click and so on. The bus is low-passed at 5 kHz, and cue times come from the same physics as the visuals.
- **Loop seam:** the cue that ends the video continues into the cue that starts it (one cue split across the end and the start), so the loop is seamless. Check that the sample step at the seam is tiny.
  - **The duck must wrap too** (episode 5): when the first line starts at 0 s, a plain `box_same` duck is 30 % at sample 0 but 100 % at the last sample, so the music jumps at the seam (a 0.037 step vs 0.004 typical). Compute `vo_env` circularly: pad `|vo|` with its own last and first `win_n` samples, then slice. The step fell to 0.0002.
- **Final loudness:** −16 LUFS, true peak ≤ −2 dBFS, **measured on the MP4**. AAC adds about 0.3–0.7 dB of peak, so the WAV must sit lower. In episode 4 a −2 dB limiter gave −1.7 on the MP4, and a −2.8 dB ceiling gave −2.7. `make_video.py` loops: mix, remux, measure, adjust the gain.

## Encode

```bash
ffmpeg -framerate 30 -i f%04d.jpg -i mix.wav -c:v libx264 -pix_fmt yuv420p -crf 20 -preset slow \
       -c:a aac -b:a 192k -shortest -movflags +faststart out.mp4
```

A sound-only change is a remux:
```bash
ffmpeg -i old.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart new.mp4
```

## Extending the engine

- **New props** go into `props.js`, `town.js` or `nature.js` when they're reusable, otherwise into `world.js`.
- **New human options** must stay backward compatible: old presets render unchanged.
- **Any new trick or gotcha** goes into this file, in the same turn.
