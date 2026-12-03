# Camera path: one continuous flow, no cuts

The whole video plays out in one world: a New Mexico airbase in 1943 at golden hour, with a hangar, a wooden test village, a fuel tank, cliffs with a bat cave, and a bomber overhead.

- **One hidden join:** at 8.3 s the camera pushes into the dentist's head mirror and comes out of its white glint into his memory of the cave.
- **Everything else is a physical move:** whips, follows and cranes.
- **Camera smoothing:**
  - The camera path is a speed-limited Catmull-Rom spline, so it never overshoots.
  - A Gaussian filter (σ 0.09 s) smooths it further.
  - A gentle three-octave handheld float adds life.
- **Motion blur:** every frame is blurred with 4–16 sub-frames over a 180° shutter (a full 360° on the fastest whips).
- **Loop:** the last frame mirrors the first: a close-up of a smug hanging bat.

| Time | Words | Shot | Move | Open loop / curiosity |
|---|---|---|---|---|
| 0.0–3.4 | "America strapped tiny bombs… to bats!" | Frozen bat asleep with a bomb strapped on; it opens one sly eye | Pull-out reveal of racks of sleeping bats | How? Why? |
| 3.6–5.7 | "Bats?! Whose crazy idea was this?!" | The General, red-faced and steaming | Push-in | Who? |
| 6.0–7.3 | "A dentist's. Seriously." | The dentist holding a bat; his head mirror glints | Whip, then a slow push | A dentist?! |
| 7.6–12.0 | "…millions of bats pour out of a desert cave…" | Into the mirror → the cave, the swarm spirals up | **Push-through the glint** → rise with the swarm, slow turn | "…and had a wild idea." |
| 12.3–16.9 | "Japan's cities… wood and paper… attics" | Swoop to the village, follow a bat into the attic vent | Swoop, then fly-through | What will they do with that? |
| 17.3–21.5 | "Chill the bats… pack a thousand… drop it!" | Back out of the vent, up under the bomber's open bay: a frozen bat snoring on the case | Crane and match the bomber's speed | — |
| 21.5–27.0 | "A parachute pops… the bats wake up… attics" | Fall with the case, chute, case splits, bats wake and stream to the houses | Fall-follow, then follow the stream | — |
| 27.3–30.0 | "…a tiny firebomb… on a timer" | Smug bat squeezing into the eave, ticking timer | Slow push-in | It's ticking… |
| 30.3–31.2 | "Ha! Prove it!" | The General laughing | Whip | **Dare** |
| 31.5–34.0 | "So they tested it… a little too well." | Airman sets the tray in the warm sun; bats wake one by one | Whip, then a push-in | **"…a little too well"** |
| 34.5–38.1 | "Some armed bats escaped… under the fuel tank" | Bats burst out and the camera chases them under the AVGAS tank | Follow | Ticking speeds up |
| 38.4–40.0 | "No, no, no, no, no!" | The General sprinting, panicking, tank behind him | Tracking | — |
| 40.05 | BOOM | Fireball behind him | Hold, then pull back | — |
| 40.4–42.4 | "The bats burned down their own air base!" | Scorched General and dentist, fire and smoke | Crane back and up | — |
| 42.8–46.5 | "Cancelled… for a much bigger bomb." | Up through the smoke; a far flash lights the horizon | Crane up into the sky | What bomb? |
| 47.0–48.9 | "But for one day… the bats won." | The smug bat hanging from the wire | Fast drop, then settle into the frame-0 close-up | **Loop** to the hook |
