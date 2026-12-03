# Local build — "Why Ships Kept a Cat" (15s test)

Built entirely in this container, no generative video service.

| Step | Command |
|---|---|
| Install | `npm install` (three.js 0.169) |
| Narration | `python3 tts.py <piper-voice.onnx> audio/vo` (Piper, en_US-ryan-high) |
| Frames | `NODE_PATH=$(npm root -g) node render.js <frames-dir> all` (headless Chromium + SwiftShader WebGL) |
| Music/SFX/VO mix | `python3 audio.py <mix.wav>` (numpy only) |
| Encode | `ffmpeg -framerate 30 -i <frames-dir>/f%04d.jpg -i <mix.wav> -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest ../ships-cat-test.mp4` |

- `main.js` — 3D world (hero warship, rival ship, harbour, ocean, lantern-lit hold), actor animation, camera path, captions.
- `characters.js` — 2D stick-figure characters drawn on canvas and shown as billboards.
- One continuous camera path. The two scene joins (deck grate, porthole) are hidden inside fly-through moves.
