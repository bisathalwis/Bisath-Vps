---
description: Stage 3 — build the 3D world and one continuous camera, verify with the checker, render storyboard.jpg + camera-path.md, then STOP
---

# /storyboard: the world, the camera and the stills

1. **Plan the worlds (Rules 20, 21, 22 & 23).** 2–4 sets, joined by pure camera fly-through portals (`kind: 'portal'`) or cutaway peels (`applyCutaway`) while the camera keeps moving.
   - **Zack-style toolkit (`lib/zack.js`, Rule 23):** use `macroDive` (exterior → sub-mm cutaway), `crashZoom` (shock beats), `orbitReveal`, `scalePullback` (payoff), `makeStudioDome` (`day`/`bio`/`dark`/`space`), `makeFresnelGlowMat`, `makeOrganicSSSMat`, `makeFlowArrow` (glowing proof arrows), `makePulseTube`, and `actBeat`/`snapExpr`/`eyelineLead` from `lib/alive.js`. For new episodes, copy `main.film.js` → `main.js` so `film.js` + `hosthd.js` + real ray-parity `contact()` run out of the box.
   - **House sets are always modern, realistic, minimalistic & cozy (Rule 22):** alabaster/greige limewash plaster walls, white-oak/walnut vertical slats & wide-plank floors, honed travertine/quartz waterfall counters, matte-black slim-frame windows & pendant lights, warm recessed LED strips, and curated stoneware/olive decor.
   - **11 cinematic techniques (Rule 21):** multi-part procedural modeling, PBR + displacement normals, GPU instancing (stars, dust, scales, bubbles, papillae), `4096×4096` tightly fitted shadow map + lower ambient fill, `PMREMGenerator` IBL (`pow(max(..., 0.0))` clamped), slope masking (`normal.y`), volumetric sun/lamp shafts, soft vapor/steam plumes, vertex-animated dust motes, and deterministic micro-shake/physics.
   - **Camera, foreground parallax & living world (Rule 20):** NEVER park the host beside a static counter gesturing. Plan **foreground parallax** (soft out-of-focus leaf, lamp rim, glass edge near lens), **one strong motivated light + real darks**, **extreme scale jumps** (wide room → macro inches from the lens), **world/light shifts on the beat** (calm → danger → relief), eye-lines flickering *before* hands move, **dynamic `focus = camera.position.distanceTo(focusTarget)`** every frame, and **top captions strictly ABOVE the host's face**.
   - Write the time map at the top of `lib/world.js`: set letter, time, what happens, join.
   - Plant **1 unspoken visual debate clue / Easter egg** in the background (noted in `publish.md`).
2. **Cast.**
   - The hero "you" is `makeHuman('host', …)` (from episode 4).
   - Real people are stylised 3D look-alikes. They never speak invented lines.
3. **Write `lib/world.js`** from episode 21's structure:
   - the sets;
   - the characters' motion as pure functions of `t`: ballistic arcs, planted feet, and the **correct-side arm** for every reach;
   - pop-up tags for every number (`makeTag`);
   - **camera keys** `[t, pos, look, fov, roll]`:
     - frame 1 is already moving;
     - whips between beats, a zoom punch on hits (`HITS`), a shake on impacts;
     - the loop key list ends exactly on frame 0's shot;
   - **one `fc(...)` focus check for every important thing the narration names, in its time window**;
   - the `title` (frame 1), the `cta` comment prompt (the last line), `hilite` caption words, and the `grade`.
4. **Iterate with stills, never full renders:**
   ```
   node render.js render _work/s 0,45,90 4        # a few frames
   ```
   - Open the JPGs and look at them.
   - Check the console output for `pageerror`.
5. **Run the checker until it's clean:**
   ```
   node render.js check _work/c.json 0-<last>:5 4
   node render.js check _work/c2.json 1-<last>:5 4
   ```
   - Both must end with `0 problem frames`.
   - Fix MISS, off-frame, CLIP and IK entries at the cause. See `30-engine.md`.
   - **Contact (Rule 20 — NEVER stub `check()` or add `noOcclude` on solid furniture/bedding/props):** keep the real ray-parity `contact()` / `occluders()` / `bodyPoints()` / `solidsBelow()` detector in `main.js` and run `node render.js check _work/c3.json 0-<last>:10 1`. There must be **0 `SINK`, 0 `FLOATS`, 0 `CLIP`, 0 `OCCL`, and 0 caption-overlap `MISS` frames.** Visually inspect close-ups of hands, fingers, head, back, hips, legs, and feet against every nearby object.
   - **Linux Colab symlink:** before pushing, commit the relative `120000` git symlink `videos/<slug>/build/assets -> ../../mosquito-rewire/build/assets` so Colab finds shared assets on the first run.
6. **Render the beat stills** (25–30 beats, the frames listed in `make_storyboard.py`), then run:
   ```
   python make_storyboard.py _work/sb
   ```
   This writes `../storyboard.jpg`.
7. **Look at the whole storyboard.** Ask the `/self-review` visual questions:
   - Does each caption match its action — and stay strictly ABOVE the host's face?
   - Is there **foreground parallax**, **strong key-vs-shadow contrast**, and **extreme scale contrast** (wide → macro)?
   - Does the **world/light itself transform** with the story (not a static stage)?
   - Is there **one screenshot-worthy "Aha!" payoff frame**?
   - Is there zero clipping/sinking/floating/crop and is every prop readable and in focus?
   - Is the hero's face readable on "you" (facing the camera, never behind his head)?
8. **Write `camera-path.md`.** Model it on episode 21's:
   - the camera rules;
   - the 3D world list (all our own designs);
   - what's labelled, not hidden;
   - a beat table of time, world, camera move and join;
   - the checker result.
9. **Update the records.**
   - `STAGES.md`: Stage 3 is "Waiting for your approval".
   - Update `docs/STATUS.md`.
   - Commit.
10. **Reply** with:
    - the path to `storyboard.jpg` (show it);
    - the joins;
    - the checker result.

    Then **STOP**.
