# The host: the channel's main character (from episode 4)

The creator as a stylised 3D character in the series' look. They're the hero who plays "you" in every new "What if?" episode.

- `turnaround.jpg`: head turnaround (front, ¾, side, back).
- `backyard.jpg`: a full-body hero view in the backyard and a close portrait.

**The look:**
- warm brown skin and dark brown eyes;
- black hair swept up with volume;
- a short, trimmed beard joined by sideburns, and a thin moustache;
- large clear crystal glasses;
- a black short-sleeved polo, jeans and white trainers.

**Where it lives:** `PRESETS.host` in `videos/earth-stops-spinning/build/lib/human.js`. That file also has the new glasses, polo, short-sleeve and trimmed-beard options. Copy that `lib/` folder into each new episode and set `PRESETS.you = PRESETS.host` in `world.js`.

**Re-render the look tests** (from `videos/earth-stops-spinning/build`):
```
node snap.js "turn.html?who=host&close=1&expr=smile" turnaround.jpg
node snap.js host.html backyard.jpg
```

The reference photo isn't stored in the repo; only the stylised character is. Episodes 1–3 keep the made-up homeowner in the blue tee.

## Look v2: approved by the creator on 23 Dec 2026, used from episode 24
Asked for by the creator: "make the character realistic too... and handsome." The old look and every delivered video stay as they are.

- `look-v2-sheet.jpg`: old next to new, laughing, shocked, pointing, full body. `look-v2-hero.jpg`: the portrait.
- **What changed:** a real human body and face shape, 52 face movements, strand hair and beard, skin with pores, layered eyes, real fingers, a proper polo, jeans and sneakers.
- **What stayed:** swept-up black hair, trimmed beard, clear glasses, black polo, jeans, white shoes. It is still an animated character, not a photo.
- **Code:** `studio/template/lib/hosthd.js` (`loadHost()`, then `makeHostHD(data)`; same `update()` call as `makeHuman`), data in `studio/assets/host/`. New: `arms.X.twist` turns the palm (0 = to the shoulder, -s*PI = away).
- **Rebuild the body:** `studio/tools/host_model/build.py` with `recipe.json` (the face sliders).
- **Look test:** `cd studio/template && node hostlook.js <outDir> '[{"name":"front","cam":"front","expr":"smile"}]'`
- **Licence:** MakeHuman base mesh and the Face Units pack, both CC0, taken from the `anny` 0.6.2 Python package (`data/mpfb2`, `data/faceunits01`). Free for commercial use.
- **Still to do before a full video:** teeth in the widest open mouth, jeans folds, and the props-and-contact check with the new body.
