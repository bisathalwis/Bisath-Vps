---
description: Stage 4 — score the audio, full render, encode, loudness fix, thumbnail, publish.md pasted in chat, then STOP
---

# /final-video: render, mix, encode and deliver

1. **Write the audio score.** Edit the cue list in `build/audio.py` for this story:
   - **Soft piano only.** Pick a new key and progression, and a new colour per world.
   - SFX on every whip, impact and press, at the physics-derived times.
   - The loop seam is one cue split across the end and the start.
   - Before mixing, grep for banned instruments: `pluck`, `saw`, `square`, `hat`, `snare`, `clap`.
2. **Do the full render, mix and encode in the background:**
   ```
   python tools/make_video.py videos/<slug> --workers 4 > videos/<slug>/build/_work/make.log 2>&1
   ```
   - This takes 30–45 min. Poll the log; don't block on it.
   - It renders every frame, mixes the audio, encodes the MP4, measures the MP4's loudness, adjusts the gain until it reads −16 ±0.5 LUFS with a true peak ≤ −2 dBFS (remuxing with `-c:v copy`), then probes the file.
   - If the render dies, re-run with `--resume`. It renders only the missing frames.
3. **Review the final video.** `make_video.py` writes `_work/final_sheet.jpg`, about 33 frames across the whole video.
   - Look at all of them.
   - Pay attention to frame 0 against the last frame (the loop), every join, and every caption.
4. **Make the thumbnail.**
   - Render a clean still with `CLEAN=1` and a `CAMMOD` close shot of the hero and the hero object (`window.__noTags = true`).
   - Edit the text in `make_thumbnail.py`: two short bold lines, and a red pill with the key number.
   - Run it to produce `../thumbnail.jpg`, then look at it at phone size.
5. **Run `/publish-pack`.** It writes `publish.md`.
6. **Run `/self-review`.** Fix anything it finds **before** delivering. Only the affected frames get re-rendered, never the whole video.
7. **Update the records.**
   - `STAGES.md`: Stage 3 is Approved; Stage 4 is "Waiting for your approval".
   - `videos/WHAT-IF.md`: "Video done, waiting for your approval".
   - Update `docs/STATUS.md`.
   - Commit the MP4 (it must be under 100 MB), the thumbnail and the docs.
8. **Reply** with:
   - the MP4 and thumbnail paths (show them);
   - the specs: duration, resolution, fps, size, LUFS, peak;
   - what you verified;
   - anything imperfect;
   - **the whole of `publish.md` pasted into the chat.**

   Then **STOP**.
