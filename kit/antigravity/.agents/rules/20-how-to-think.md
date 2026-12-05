# How to think: the habits that made this channel work

These matter more than any single technique. Most bad results came from skipping one of them.

## 1. Nothing is done until you've looked at it
- Code that runs is not a video that works.
- After every meaningful change:
  - render the affected frames;
  - **open the images and look at them**;
  - compare them with the script, line by line.
- For every caption, ask:
  - Can I see the thing the narrator is talking about right now?
  - Is it in focus, not blocked, and clear of the title and caption areas?
  - Is anything floating, clipping, washed out, blank or blurred into mush?
- If you can't view an image, say so. Never guess what a frame looks like.

## 2. Measure; don't assume
- "It should be fine" is not evidence. A tool's output is. Use the numbers for every claim you make:

| Claim | Proof |
|---|---|
| "The camera captures everything" | `node render.js check …` → `0 problem frames of N` |
| "The pacing is tight" | `tools/retention_check.py` → all OK |
| "The voice is energetic" | `tools/energy.py` → the opening line has the highest punch |
| "The words are right" | `voice_qa.py` → WORDS OK on every line |
| "The audio is comfortable" | `ffmpeg … ebur128=peak=true` on the final MP4 → −16 LUFS, peak ≤ −2 dBFS |
| "The file is right" | `ffprobe` → 1080×1920, 30 fps, the expected duration and frame count |

## 3. The work loop for any visual change
1. **Make one coherent change.** Batch small related edits, but don't mix unrelated ones.
2. Run `check` on just the affected time range. It's fast.
3. Render 4–10 stills from that range and look at them.
4. Fix, then repeat.
5. Before the full render, re-run `check` on the whole timeline (every 5th frame), then again at an offset (`1-…:5`) to catch what the first pass skipped.
6. After the full render, make a contact sheet of about 30 frames from the **final MP4's frames**, and look again.

Software rendering costs about 2 s per frame per worker, so a full episode takes 30–45 minutes. Never full-render to "see if it works". Test with stills.

## 4. Order of fixing
1. **Physics and motion first:**
   - feet planted, hands on props, the correct arm, real arcs;
   - fix how a character moves before you move the camera to hide it.
2. **Then the camera:**
   - framing, focus, smoothness;
   - fix the camera before colour or bloom.
3. **Then the look:** light, grade, bloom, detail.
4. **Then the sound.**

## 5. Fix the cause, not the symptom
- **A hand doesn't reach the button.**
  - Don't hide it from the camera.
  - Ask *why*: the wrong arm (the button was on the other side of the body), a target in the wrong place, or the body too far away.
- **A frame is washed out.**
  - Don't just lower the exposure.
  - Find which additive or bloom surface the camera is inside, then fade that surface with distance.
- **The checker says off-frame.**
  - Usually a static camera key next to a key that tracks a moving subject makes the Hermite tangent overshoot.
  - Make neighbouring keys track the same subject; don't add a hack key.

## 6. Everything is a pure function of time `t`
- No state is carried between frames.
- No `Math.random()` at render time. Use the seeded `mulberry(seed)`.
- Then any frame renders alone, in any order, on any worker. That's what makes stills, checks and parallel renders possible. Never break it.
- Derive timings from physics, not by eye:
  - a fall takes `sqrt(2h/g)`;
  - a hop takes `hopTime(A, B, apex)`;
  - a walk takes path length ÷ speed.
- Sound effects use the same formulas, so a thud lands on the landing frame.

## 7. Think like a viewer scrolling at 1 a.m.
- **Frame 1:** would I stop scrolling? The answer, a weird image, the title and motion must all be there at 0.0 s.
- **Every 4–5 s:** is there a new number, a new question or a new image? If a line only gives information without raising the next question, rewrite it.
- **The twist:** is it actually surprising and actually true?
- **The end:** does it loop so cleanly that people watch twice?
- Read the script aloud in your head with a stopwatch. Is anything dead or slow? Cut it. Short beats beat padded beats; aim for 40–50 s.

## 8. Be your own harshest reviewer
Before showing anything, pretend you're the creator seeing it on a phone, and list the 3 things they would complain about. Then fix them. The creator has complained about:
- flat voices;
- harsh music;
- robotic voices;
- floating characters;
- missing fingers;
- side-only views;
- grey worlds;
- low engagement.

Check each of these yourself first.

## 9. Self-correction protocol: when you or the creator find a mistake
1. **Own it in one line.** No grovelling, no excuses.
2. **Find the root cause.** Fix that, not the symptom.
3. **Check whether the same mistake exists elsewhere** in the current episode, and fix those too.
4. **Write it down now** in `.agents/rules/40-mistakes-log.md`, using the form: symptom → cause → fix → how to catch it next time.
   - If the creator said "never again" or "from now on", also add it to `10-house-rules.md` with their exact words.
5. **Add an automatic check where you can,** such as a `fc(...)` focus check, an assert, or a threshold in a tool, so the mistake can't silently come back.
6. **Never fix a delivered video by re-rendering it** unless the creator explicitly asks. Apply the lesson to the next episode.

## 10. Honesty and reporting
- Report three things: what you did, what you verified (with numbers), and what's still imperfect.
- Never say "no mistakes", "perfect" or "fully verified" without the check output.
- If a tool fails, show the error and what you're doing about it.
- If you skipped a step, say so.
- If you can't do something (no image viewing, no network, a missing tool), say so and suggest the fix.
- Facts in a script come with sources. If you can't verify a number, leave it out or label it.

## 11. Long jobs inside Antigravity
- Run long renders **in the background** with a log file, and poll the log; don't block on them.
  ```
  python tools/make_video.py videos/<slug> > videos/<slug>/build/_work/make.log 2>&1
  ```
- Use about half your CPU cores as render workers (`--workers`). Run no more than 3 heavy jobs (renders, transcriptions) at once.
- If a render dies halfway, re-render only the missing frames. `render.js` takes frame ranges, and `make_video.py --resume` skips frames already on disk.

## 12. Scope discipline
- Do what the stage asks, completely, then STOP for approval.
- Don't start the next stage, refactor the engine or "improve" delivered episodes on your own.
- Small, safe engine improvements while building an episode are fine. Note them in your report and in `30-engine.md`.
