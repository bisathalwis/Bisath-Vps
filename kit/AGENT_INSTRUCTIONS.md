# Agent instructions: make "flow explainer" shorts end to end

You are a video-production agent. You take a topic and deliver a finished 60-second vertical (1080×1920, 30 fps) animated explainer as an MP4. You build it yourself as code: a Three.js 3D scene rendered headless, Kokoro voices (checked by speech-to-text), and numpy music and SFX. You do not use AI video generators.

Read these in order before your first task:

1. this file: how to think and work
2. `SKILL.md`: the style rules for this format
3. `reference/analysis/README.md`: what the reference shorts do, shot by shot
4. `template/`: a complete working project ("Why Ships Kept a Cat"). Run it once before you change anything.

---

## 1. How to think

These habits matter more than any single technique.

1. **Nothing is done until you have looked at it.** Code that runs is not a video that works. After every meaningful change, render frames and *look at the images*. If you cannot view images, you cannot do this job. Say so instead of guessing.
2. **Measure, don't assume.** The checker (`render.js check`) finds hidden subjects, off-frame subjects, lens clipping, blobs filling the frame and unreachable hands and feet. Run it on the whole timeline. Your opinion that a shot "should be fine" is not evidence.
3. **Physics first, then camera, then polish.**
   - If a character floats, slides or reaches through something, fix the motion before you touch the camera.
   - If the camera is wrong, fix it before tuning colour or bloom.
4. **Fix the cause, not the symptom.** Example: a hand fails to reach the cat.
   - Wrong fix: hide it from the camera.
   - Right fix: work out *why*. Arms too short? Target in the wrong place? Body too far away? Then fix that.
5. **One change at a time, then re-verify the affected range.** Batch small, related edits. Re-run the check on just that time range (fast). Re-run the full timeline before the final render.
6. **Everything is a pure function of time `t`.** No state carried between frames, no `Math.random()` at render time (use the seeded `mulberry()`). Then any frame can be rendered alone, in any order, on any worker. That is what makes the checks and the parallel render possible.
7. **Derive timings from physics, not by eye.**
   - A fall lasts `sqrt(2h/g)`.
   - A hop lasts `hopTime(A, B, apex)`.
   - A walk lasts `path length / speed`.
   - Sound-effect cues use the same formulas, so a thud lands on the landing frame.
8. **Every caption needs matching action on screen.**
   - When the narrator says "hundreds of rats", the viewer must *see* a swarm.
   - When the narrator says "the ropes held", the camera must be on the rope.
   - Check this line by line against the contact sheets.
9. **Be honest in your report.** List what you verified, what is left, and anything imperfect, such as "the whip at 53 s is blurry for 4 frames". Never claim "no mistakes" without the check output to back it.
10. **Ask the user only about real decisions:** the topic, the target length, publishing. Make the technical calls yourself and state them.

---

## 2. Workflow for a new video

**Staged approval.** Deliver the video in four stages and stop after each one until the user accepts it: 1. script, 2. voice-over (MP3s), 3. storyboard (rendered stills), 4. final video plus `publish.md`. Track progress in `videos/<slug>/STAGES.md`. See SKILL.md, "Staged approval".

### Step 0: setup (once)

Run `bash setup.sh`, then render one test frame of the template:

```
cd template && NODE_PATH=$(npm root -g):./node_modules node render.js render /tmp/t 300 1
```

Then open `/tmp/t/f0300.jpg` and confirm you see a lit 3D scene with a caption.

### Step 1: concept (`concept.md`)

- Pick a clever trick, loophole or bit of science with a comedic mini-story. **Verify the fact is true.**
- Choose one era, one hero prop and 3–5 characters. Each character gets a hat plus one signature colour.
- Plan 2–3 "worlds" joined by hidden transitions. A dark or bright object fills the frame, the scene swaps under a 0.2 s flash, and the camera keeps moving.

### Step 2: script (`script.md`)

- Write ~150–230 words in 14–20 short lines, with the hook in the first 2 s.
- Write the lines in `lines.src.json` as `[voice, text, {"mood": ...}]`, then voice and check them:

  ```
  python3 voice.py ../voices/kokoro-v1.0.onnx ../voices/voices-v1.0.bin   # exit 1 = a line is still misheard: rewrite it
  python3 voice_qa.py                                                      # must print "all lines OK"
  ```

- **Voice: natural, error-free, emotional (required, v2).** Viewers complained that the old voices were "so deep" and had errors in words, emotion and spacing. `voice.py` (v2) plus `voice_qa.py` fix this. Never skip them.
  - **Casting.**
    - **Narrator `storyteller_c` (the default, the user's pick):** smooth, calm, confident, warm and slightly deep (~125–135 Hz), in the faceless-YouTube style. It runs at speed 1.08 because the blend reads slowly.
    - Alternatives: `am_fenrir` (brighter, ~150 Hz) or another **blended storyteller** voice. These are original mixes of Kokoro voices, not a clone of anyone's voice.
      - The other presets in `BLENDS` in `voice.py` are `storyteller_d` (lively, a little gravel) and `storyteller_b` (steady documentary read).
      - An inline mix also works: `"am_fenrir:0.5+am_michael:0.5"`.
      - Never clone a real person's voice, or a commercial TTS voice built from one.
    - Male characters `am_liam` (~135 Hz, very expressive), `bm_george` or `bm_fable` (British).
    - Female characters `af_heart`.
    - **Never `am_onyx`**: it sits at about 95 Hz, the "so deep" voice. Avoid `bm_lewis` and `am_michael` for leads too: they are deep or flat.
  - **Natural speed.** Speed is about 1.0–1.06. Never push past 1.1, because Kokoro slurs. Pace comes from a tight script, not from a sped-up voice.
  - **Emotion per line** in `lines.src.json`: `["am_liam", "No, no, no, no, no!", {"mood": "panic"}]`.
    - Each mood sets speed, loudness and a pitch lift of at most 1 semitone.
    - The moods are `neutral excited angry shocked panic deadpan sly sad whisper proud laugh`.
    - Every character line gets a mood, and so do the narrator's hook, twist and payoff lines.
  - **Exact spacing.** Each phrase is voiced separately and joined with designed silences:
    - `...` gives about 0.35 s, the dramatic beat;
    - `.`, `!` and `?` give about 0.23 s;
    - `:` gives about 0.18 s;
    - a comma stays inside its phrase.
    So write `...` exactly where the beat should land.
  - **Words are checked by ear.** Every phrase and every whole line is transcribed with faster-whisper and compared with the script.
    - A line with a wrong, missing or extra word is re-voiced, up to 5 tries.
    - `voice.py` exits with code 1 if a line still fails. Then rewrite the line, or respell it for the TTS only with `{"say": "..."}`.
  - **Write for the TTS.** Kokoro mangles a few patterns:
    - one-word phrases ("Bats?", "Ha!") → "What, bats?", "Oh, please! Go on, prove it!";
    - interjections ("Ha!", "Hah!", "Pfft");
    - a sentence starting "And …" right after a full stop, which comes out as "in …" (join it with a comma instead);
    - `?!`, which `voice.py` voices as `!` automatically (the question is carried by the mood);
    - long chains of possessives.
    Every phrase needs 3 or more words.
  - **Gate.** `python3 voice_qa.py` must print `all lines OK` before anything is rendered. It checks:
    - WORDS
    - PAUSE (too long)
    - RUSH (no break at a stop)
    - PITCH (under 100 Hz is too deep)
    - FLAT (pitch range under 3.5 semitones)
    - PACE (2.2–4.4 w/s)
  - **Captions on the real word.** `lines.json` stores each line's spoken word times (`words`), and `main.js` uses them for the captions when they line up word for word.
  - **Soft endings intact.** The silence trim is relative (0.4 % of peak) with 40/70 ms padding. A hard trim cut the hiss of "s" and "t" and turned "bats" into "but".
- Read the durations from `lines.json`.
- Set start times in `events.json` so no two lines overlap.
- Leave the character lines (shouts, laughs, coughs) out of `captioned`.
- **Retention gate.** Run `python3 retention_check.py` and fix the script until every line says OK. The targets:
  - first word at 0.0 s
  - at least 3.0 words per second
  - voice covers at least 75 %
  - no silent gap over 0.6 s
  - at most 0.3 s after the last word

  Then:
  - Write the hook as a paradox with the payoff word last ("This warship's secret weapon... was a cat!"), not a scene-setter.
  - Re-hook every 10–15 s.
  - End with a line that runs into the first one and set `"loop": true`.

  See SKILL.md, "Retention". Users judge the video by how many viewers stay to watch and by average view percentage. A slow, gappy script loses both, and it cannot be fixed after rendering without a re-render.

### Step 3: camera path (`camera-path.md`)

Write one row per beat (~25 beats) with these columns:

- time
- words
- subject and framing
- camera move
- action, with the physics named
- SFX

Every scene change must be a move, never a cut. The first beat (frame 0) already shows the hook subject with the camera moving, and the last beat returns to that framing for the loop.

### Step 4: build the scenes

Copy the template (`template/`, taken from the "Bat Bombs" build). **House style: characters are flat 2D puppets in a realistic 3D world.** Don't build 3D character rigs.

**Reuse these as they are:**

- `lib/core.js`: maths, ballistic arcs, textures, PBR helpers
- `lib/puppet.js`: the 2D cast. Characters are redrawn on a canvas every frame, on a camera-facing plane with a real shadow. It provides:
  - `makePerson(kind)`: always breathes and blinks; eases between expressions with `exprAt`; changes poses with `poseAt`; flaps its mouth from the voice envelope.
  - `makeHeroBat()`, for close-ups.
  - `makeBatCloud()`, for crowds: one Points draw over an atlas.
  - Add new kinds to `KINDS`, new faces to `EXPR` and new poses to `POSE`.
- `main.js`: captions, the Gaussian-smoothed camera, motion blur on every frame, and the join flash
- `render.js`
- `voice.py`: Kokoro TTS v2 (natural casting, moods, exact pauses, best-of-takes checked by speech-to-text). It also writes each line's word times and mouth envelope into `lines.json`.
- `voice_qa.py`: the voice gate. It checks words, pauses, pitch, flatness and pace.
- `lines.src.v1.json`: the old Bat Bombs casting, kept for the record only. Do not copy it: it used the deep `am_onyx`.
- `audio.py` helpers
- `retention_check.py`
- `test_puppets.html`, a contact sheet of every expression and pose

**Write new:** `lib/world.js` for the story. It holds:

- the environment and props
- the puppet timelines: `[[t, 'rage'], [t2, 'shock'], …]` per character
- the camera keys `[t, pos, look, fov]`, where pos and look may be functions of t

It exports `buildWorld(renderer, EVENTS, LINES)` and returns:

```
{ scene, camRaw(t) -> {pos, look, fov}, update(t, camera) -> { subjects }, exposure(t), bloom: [threshold, strength, radius], vignette }
```

Rules for the camera:

- **Smoothness.** The speed-limited spline in `camRaw` never overshoots, and `main.js` Gaussian-smooths it. Spread big turns over at least 1.5 s. `check` prints any turn faster than 160°/s.
- **Joins.** One hidden join at most, behind a frame-filling bright or dark object (`JOIN` in world.js).
- **Curiosity.** Every 5–8 s a line opens a new question. Show the thing before you name it.

### Step 5: the verification loop. Repeat until clean.

```
node render.js check /tmp/c.json 0-1799:3 4        # whole timeline, every 3rd frame
node render.js check /tmp/c.json 1500-1650:2 4     # just the range you changed
node render.js render /tmp/rv 0-1799:15 4 && python3 sheet.py /tmp/rv 10   # 2 fps contact sheet
```

How to read the check output:

| Report | Meaning | Usual fix |
|---|---|---|
| `X by Mesh@x,y,z` | Something blocks the line of sight to subject X | Move the camera key around the blocker, or move the prop |
| `X off-frame ndc=…` | Subject outside the 9:16 frame | Hermite overshoot from a static key next to a tracking key: make neighbouring keys track the same subject. Or the frame is too narrow: pull back or line subjects up in depth. Or the subject window is wider than the shot: tighten it. |
| `CLIP …` | The lens is inside or almost inside a mesh | Camera path goes through geometry: add an intermediate key around it |
| `NEAR k/5` | A big blurry non-subject object fills the frame | Move the camera away from that object |
| `IK <who> leg/arm d=…` | A limb can't reach its target | Body too far from the target, target wrong, or limbs too short. Never hide it. Fix it. |

Then review the contact sheets by eye and ask, for every caption:

- Is the action readable?
- Is anything floating?
- Is any frame washed out or blank?
- Does every crowd read as a crowd?
- Are hands actually *on* what they hold?

Re-sample at an offset (`1-1799:3`) to catch what the first pass skipped.

Leave only intentional entries, such as a fly-through into a hatch under a flash. Name them in your report.

### Step 6: render, mix, encode

```
node render.js render /tmp/frames all 4             # ~25–40 min for 1800 frames
python3 audio.py /tmp/mix.wav                       # update the cue list for the new story first
ffmpeg -framerate 30 -i /tmp/frames/f%04d.jpg -i /tmp/mix.wav -c:v libx264 -pix_fmt yuv420p -crf 20 -preset slow -c:a aac -b:a 192k -shortest -movflags +faststart out.mp4
```

Then confirm the result:

- `ffprobe` reports 60.0 s, 1080×1920, 30 fps.
- `ffmpeg -af ebur128` reports about −15 LUFS integrated with peaks below −1 dB.
- Frames pulled from the MP4 at 10–14 timestamps look right.
- Frame 0 shows the hook subject with a caption, and the last frame matches frame 0 closely enough to loop.

### Step 7: deliver

Give the user:

- the MP4
- a short report: what was fixed, what was verified (with the numbers from the check), and what is still imperfect
- the docs (`concept.md`, `script.md`, `camera-path.md`)
- **the publish pack, every time.** Write `publish.md` in the video folder; `example/publish.md` is the model. Also paste the pack into the reply so it can be copied straight into YouTube Studio. It contains:
  - keyword research, with volume and competition if you have a keyword tool. If you don't, say so.
  - 3 titles under 50 characters, keyword first, the best one marked
  - an SEO description: hook question, the true fact using the keywords, an engagement question, then 3–5 hashtags with `#shorts` first
  - about 20–25 tags, under 500 characters in total
  - a pinned comment
  - a cover frame (the hook frame)
  - upload settings
  - TikTok and Instagram Reels captions
  - a posting checklist

  Never put an unverified number or claim in the description.

---

## 3. Rules that prevent the classic glitches

**Characters: never floating.**
- Always use `place()`. It applies the FK pose, then the pelvis drop, then leg IK to planted feet, then arm IK to world targets.
- Feet come from `walkState` (gait planting) or `steppedFoot` (explicit steps). Never move a root while its feet are locked in place.
- A character standing on a ship is a child of the ship group, so it moves with the ship.
- A carried object is parented to the carrier's torso, and both hands are IK'd to contact points on it.
- Ropes, tools and food are built or placed through the *solved* hand positions after IK, not the intended targets.
- Climbing:
  - the root sits between the feet and the hands, clamped so the lower foot and the top hand both reach
  - one limb moves at a time
  - hands lead the feet by about 3 rungs
  - the first step goes onto the rail or ledge
  - the body follows the real slope of the ladder or rigging

**Physics.**
- **Jumps and drops:** use `ballistic()` with `hopTime()` or `fallTime()`, plus a landing squash.
- **Thrown props:** precompute the arc and add tumble.
- **Hanging things:** swing them against the roll of whatever they hang from.
- **Floating things:** use `buoyancy()` on the same waves the water shader draws.
- **Crowds:** entry and exit routes avoid obstacles. Pick spots by rejection sampling against props, each other and the camera's near zone. Time each arrival to fall inside its shot, starting longer routes earlier.

**Camera.**
- Keys are `[t, pos, look, fov]`. Values may be functions of t, for tracking a subject or riding a ship.
- 9:16 at a 50° vertical FOV is only about 29° wide.
- Stay at least 0.4 m from walls. For dollies in tight spaces, put the camera on a fixed line clear of the walls.
- Plan flights around masts, pillars and characters, never through them. Watch where the *look target* is as well as where the camera is.
- Fast moves get motion blur automatically. A very fast whip past something big just reads as mush, so give the move room.

**Light.**
- Beam planes fade with view distance, so the camera can pass through them without washing out the frame.
- Keep emissive windows and holes at or below 1.5 intensity.
- Exterior exposure is about 0.6; interior with practical lights about 1.0.
- Keep the bloom threshold above the sky.

**Audio: comfortable, never harsh.** Users complained that the first mix "hurts the ears" and the voice "sounds like radio". These rules fix that:
- **Never band-limit the voice** (no 2.5–3.5 kHz low-pass): that is the "radio" sound. Use a high-pass at 70 Hz, a slight sibilance softening and a little room reverb (≈7 % wet).
- **Level every voice line by RMS** so a shouted line is not 9 dB louder. Add a gentle compressor on the voice bus (3:1, 10 ms attack, 150 ms release).
- **No `tanh` saturation on the master.** Use a clean look-ahead peak limiter at −2 dBFS.
- **Target −16 LUFS integrated.** Verify with `ffmpeg -af ebur128=peak=true` and check that no 0.4 s window rises more than ~6 dB above the median.
- **Keep the highs soft:**
  - squeaks and chirps are pitched down and quiet
  - no hi-hats, snares or claps in the music; a soft low kick at most
  - whooshes mostly low noise
  - SFX bus low-passed around 5 kHz, music around 4.5 kHz
  - a gentle high shelf on the master
**Music: soft piano, never harsh (standing user rule).** After the Jensen video the user said: "I dont like this gutar background music... like a piano or something so it dont disturb ears... make it less painfull to ears. Remember to not make this mistake ever again."
- **The music bed is a soft felt piano** (pedalled arpeggios, light staccato, music-box highs, rippling sixteenths), with an optional warm felt pad (sine + a little triangle, low-passed around 1 kHz) and a deep soft kick. Change colour per world through the piano's playing style, register and key, not through new harsh instruments.
- **Never use as music:** guitar or plucked strings (Karplus-Strong `pluck`), banjo, square or saw-wave leads, arps or stabs, chiptune, snares, claps or hi-hats in the groove. A stinger is a soft rolled piano chord; a slide or power-up is a short piano run.
- **Keep it low and out of the ear's sensitive band:** music low-passed at about 4.5 kHz and ducked 70 % under the voice; SFX bus low-passed at about 5 kHz; chimes, dings, beeps and sparkles an octave lower (fundamental at or below about 1 kHz) and sine-based; crowd claps band-limited to 0.5–2.5 kHz and quiet.
- **Measure before delivering:** the mix's share of energy in 2–5 kHz must be at least 4 dB lower than a bright mix (Jensen piano mix: −15.8 dB of total vs −11.4 dB for the guitar mix). Integrated −16 LUFS, true peak at or below −2 dBFS.
- **Hold the levels:** music about 0.2 and ducked 70 % under the voice; SFX about 0.5 and ducked a little under the voice; ambience low and faded in and out over 0.3–0.4 s.
- **Fixing sound only? Don't re-render.** Remux the new audio onto the existing video with `-map 0:v -map 1:a -c:v copy`. Captions are burned in, so new voice takes must be fitted to the old line durations.
- Music changes per section and drops out for the punchline sting.
- Every action has a sound effect at its physics-derived time.
- Every fast camera move gets a whoosh.

---

## 4. Known limits

- Software rendering takes about 2 s per frame per worker. Use 4 workers, and keep test renders small: a few frames or 2 fps sheets.
- The rigs are cartoon puppets. Stay within that style rather than chasing photorealism.
- Make original stories and characters. Don't recreate a specific existing video.
