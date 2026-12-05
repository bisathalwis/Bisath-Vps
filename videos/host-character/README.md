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
