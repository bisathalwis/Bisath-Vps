---
description: Stage 3 — build the 3D world and one continuous camera, verify with the checker, render storyboard.jpg + camera-path.md, then STOP
---

# /storyboard: the world, the camera and the stills

1. **Plan the worlds.** 2–4 sets, joined by hidden joins: a white flash or a dark dip while the camera keeps moving.
   - Write the time map at the top of `lib/world.js`, as in episode 21: set letter, time, what happens, join.
   - Reuse the house kit (`town.js`, `nature.js`, `props.js`). Build only the new set pieces.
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
   - **Contact:** also run `node render.js check _work/c3.json all 4` (every frame). There must be no `SINK` or `FLOATS` lines: a body inside a sofa, a prop or the ground, or hovering above it, is a hard fail. The world must report `actors` from `update()`. Once per episode, deliberately sink a pose to prove the check catches it.
6. **Render the beat stills** (25–30 beats, the frames listed in `make_storyboard.py`), then run:
   ```
   python make_storyboard.py _work/sb
   ```
   This writes `../storyboard.jpg`.
7. **Look at the whole storyboard.** Ask the `/self-review` visual questions:
   - Does each caption match its action?
   - Is anything washed out, blank, floating or clipped?
   - Is the hero's face readable on "you"?
   - Are the worlds vibrant?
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
