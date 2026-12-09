# What If You Cooled Your House With an Open Fridge? Camera path (Stage 3)

**The camera:** one flowing camera for 44.58 s, with no hard cuts.
- **Two places:**
  - your kitchen in the mint-and-coral house, including the outside of the same wall;
  - a print shop in 1902, in sepia.
- **Joins between shots are hidden in a whip smear (a directional blur) or a white flash:**
  - 4.46 s: frame 1 → inside the fridge (whip);
  - 10.24 s: your face → the fridge's face (whip);
  - 18.00 s: the back coils → top-down (whip up);
  - 21.70 s: top-down → into the compressor (whip down);
  - 24.46 s: the compressor → the thermometer (whip);
  - 26.20 s: the thermometer → your big reaction (whip);
  - 29.49 s: water vision → inside the fridge, the frost (whip);
  - 31.93 s: the shivering fridge → your face, "Wait." (whip);
  - 34.47 s: through the wall → outside (whip);
  - 37.47 s: outside → 1902 (white);
  - 42.78 s: 1902 → the kitchen (white);
  - 44.30 s: "So tomorrow..." → frame 1 (whip): the loop.
- **Smoothing:** the camera moves on Hermite curves, never smoothed across a join, with motion blur (more samples on fast moves).
- **Snap zooms** land on the key words:
  - first half: GENIUS, 4 °C, IT WORKS, FRIDGE, COLD, HEAT PUMP, HEATER, CIRCLES, MOTOR, MORE HEAT;
  - second half: WARMER, WARMING, WATER, GLACIER, WAIT, HOT, INVENTION, AIR-CONDITIONER, PLOT TWIST, 1902, FLAT, STILL GENIUS.
- **Shakes:**
  - the compressor humming (22.6 s and 23.2 s);
  - your reaction (26.3 s);
  - the paper snapping flat (42.2 s).
- **Timing:** times follow your approved voice B (`build/events.json`, 44.58 s).
- **Cutaways:**
  - the back wall disappears when the camera goes behind the fridge (coils, compressor);
  - the ceiling lifts away for the top-down shot.

**The world clock** runs separately from your voice and the captions:
- **0.35× slow-mo** while the frost grows (29.5–31.2 s).

**The looks (on the existing realistic pipeline, `build/lib/real.js`):**
- **X-ray heat vision (13.3–16.0 s):**
  - the fridge's shell turns see-through;
  - glowing heat dots travel the real loop: food → cold plate → compressor → back coils → room → back in the open door.
- **Heat haze** off the back coils, the compressor and the air-conditioner's outside grille.
- **Water vision (27.7–29.5 s):** the kitchen turns blue and droplets stream into the open fridge.
- **Sepia** for 1902: low saturation, a warm tint, dust in window light.

**The kitchen:**
- tile floor;
- mint walls, coral counters;
- a window onto the lawn and the neighbours' pastel houses;
- a floor fan;
- a wall thermometer with a plain scale and no numbers.

**The fridge:** a plain white top-freezer of our own, with no logo:
- a cartoon face on the freezer door (moods: happy, guilty, hot and panting, shivering with chattering teeth);
- glass shelves, food with no brands;
- a cold plate where the frost grows;
- back coils and the compressor.

**The host:** the same look as `PRESETS.host`, unchanged. Nothing in your hands.
- **The 1902 workers** are generic characters of our own, seen only from behind (no real people's likenesses).

**Faces (one readable expression per line):**

| Time | Line | You | The fridge |
|---|---|---|---|
| 0 | "...Genius." | smug, arms spread, then a point | happy |
| 4.5 | "Fridges make cold..." | proud, basking, hands on hips | happy |
| 7.6 | "It works!" | excited; glasses fog white | happy |
| 8.6 | "My face is freezing." | nervous, arms hugged, shivering | happy |
| 10.2 | "Problem one..." | deadpan (watching) | guilty grin, a sweat drop, shakes its head |
| 12.8–24.5 | heat pump, heater, loop, motor | deadpan → worried, hands on hips | hot, panting |
| 26.2 | "It's warming up." | **THE reaction:** mouth wide, hands to cheeks, sweat | — |
| 27.1 | "Room air is full of water." | nervous, arms crossed | guilty |
| 30.6 | "...growing a glacier." | — | blue, shivering, teeth chattering |
| 31.9 | "Wait." | shock → excited (eureka finger) → sly glance at the window | — |
| 34.5 | "I just invented the air-conditioner." | proud → proud chin, hands on hips | — |
| 42.8 | "Still genius." | proud chin, a nod | happy |
| 43.9 | "So tomorrow..." | sly look at the fridge | guilty (it knows) |

## Comedy pass (the gags)

1. **Frame 1:** you are already doing it, arms spread like a beach holiday, in front of a fridge with its door wide open.
2. **Fridge-cam:** the camera is the food's point of view, looking out at you.
3. **Fogged glasses** on "It works!": proof that you are half right.
4. **The fridge has a face,** and it knows.
   - Guilty grin and a sweat drop on "doesn't make cold".
   - It shakes its head.
   - It pants with its tongue out while its back heats the kitchen.
   - It shivers with chattering teeth as the glacier grows.
5. **"HEAT GOING IN CIRCLES":** the arrows literally go round and round, then speed up.
6. **The thermometer arrow** bobs upward while you are still claiming it works.
7. **The one big reaction:** a whip straight into your sweating face on "warming up".
8. **"MY INVENTION!"** on the air-conditioner, and then immediately...
9. **...PLOT TWIST:** 1902, and it was built for paper. The paper snaps flat the instant the machine starts.
10. **The loop:** "So tomorrow..." with a sly look at the fridge, which looks guilty again.

## Checks

- **Focus and contact check:** every 3rd frame (446 frames) has **0 problem frames**: no subject blocked, off-frame or under a caption; no camera clipping; no sinking or floating, for you and both 1902 workers.
- **Negative contact test:** I moved you 5 cm into the floor and then 15 cm into the air on purpose. The checker flagged both ("SINKS 4.6 cm below the ground", "FLOATS 13.9 cm"), and I restored the positions.
- **Pace check** (`kit/antigravity/tools/pace_check.py`):
  - average 1.55 changes a second (target ≥ 0.7);
  - longest gap 1.28 s (target ≤ 1.5 s).
