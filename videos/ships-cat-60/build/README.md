# Why Ships Kept a Cat: 60 s build

Everything is generated locally: Three.js scenes rendered headless, Piper narration, and numpy music and SFX.

| Step | Command |
|---|---|
| Install | `npm install` (three) |
| Narration | `python3 tts.py <en_US-ryan-high.onnx> audio/vo` |
| Verify | `NODE_PATH=$(npm root -g) node render.js check /tmp/check.json 0-1799:3 4` (occlusion, off-frame, lens clipping, frame-filling blobs, unreachable IK) |
| Contact sheet | `node render.js render /tmp/rv 0-1799:15 4 && python3 sheet.py /tmp/rv 10` |
| Render | `NODE_PATH=$(npm root -g) node render.js render /tmp/frames all 4` |
| Audio | `python3 audio.py /tmp/mix.wav` (cue times derived from the same physics as the scenes) |
| Encode | `ffmpeg -framerate 30 -i /tmp/frames/f%04d.jpg -i /tmp/mix.wav -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k -shortest ../ships-cat-60.mp4` |

## Files

| File | Contents |
|---|---|
| `lib/core.js` | Maths, ballistic arcs, waves and buoyancy, textures |
| `lib/rigs.js` | Person, cat, rat and gull rigs; analytic two-bone IK |
| `lib/act.js` | `place()`: FK, then pelvis drop, leg IK to planted feet, then arm IK to real targets; gait and route helpers |
| `lib/world.js` | Sky, ocean shader, ships, harbour, the hold |
| `lib/harbour.js` | Scene 1 (0–9.4 s) |
| `lib/hold.js` | Scene 2 (9.4–40.8 s) |
| `lib/sea.js` | Scene 3 (40.8–60 s) |
| `main.js` | Compositing, motion blur, captions, flash joins, checker |
