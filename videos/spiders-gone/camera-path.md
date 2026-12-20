# Episode 22 — camera path (`spiders-gone`)

55.71 s, 1080 × 1920 at 30 fps, one unbroken camera. No hard cuts anywhere: every join is a
whip-smear, a white flash or a dark dip, and the camera may change place only inside one.

## Joins

| At | Kind | Into |
|---|---|---|
| 7.66 | whip (0°) | the garden path |
| 10.93 | white (0.16 / 0.28) | the species grid |
| 16.41 | whip (180°) | the garden, you shrug |
| 20.33 | dark (0.22 / 0.34) | the dew web |
| 24.48 | whip (90°) | the weighing scales |
| 32.47 | whip (0°) | the crop field |
| 40.24 | white (0.18 / 0.32) | the sunlit lake wall |
| 46.98 | white (0.16 / 0.30) | the hallway again |
| 55.54 | white (0.34 / 0.20) | **frame 1** — the loop |

## Sets

Each set sits at its own XYZ offset so nothing interacts. `H` hallway (0,0,0) · `G` garden path
(5000,0,0) · `S` explainer studio (−5000,0,0) · `W` macro dew web (0,0,5000) · `F` crop field
(0,0,−5000) · `A` sunlit lake wall (10000,0,0).

## Shot by shot

| Time | Set | Shot | Move |
|---|---|---|---|
| 0.00–1.28 | H | **Frame 1.** Macro on the skirting board: the jumping spider stands there, the shoe swings in and dead-stops | 5 cm pull-back, snap zoom on the stop |
| 1.28–3.60 | H | The camera rides the rebound back to you, holding the shoe | arc up and round, fov 38 → 38 |
| 3.60–7.66 | H | You, deadpan, shoe in hand, in the hallway | slow push, head held below the caption band |
| 7.66–10.93 | G | Down the garden path to the empty porch corner; the ghost web fades in | long dolly, fov 44 → 34 |
| 10.93–16.41 | S | The grid of ~53,000 species; about 25 light red | push in, then a hold on the lit pair |
| 16.41–20.33 | G | Back in the garden, you shrug | slow push onto the shrug |
| 20.33–24.48 | W | The dew web: beads fill the spiral, the fly flies in and is caught, the web rings | dive from 1.15 m to 0.34 m, fov 34 → 29 |
| 24.48–32.47 | S | The scales: insects pile on one pan, every human alive on the other, the beam tips | orbit left, drop to the tipping beam |
| 32.47–40.24 | F | The crop field under a sky of insects; down to the hero mosquito on a leaf | a 4 m dive into macro, fov 46 → 29 |
| 40.24–44.34 | A | The jumping spider walks in; its face fills the frame | macro push, 0.18 m → 0.055 m |
| 44.34–45.28 | A | The mosquito resting flat | fast move, held still on arrival |
| 45.28–46.30 | A | The mosquito resting at an angle — the *Anopheles* cue | fast move, then the crouch |
| 46.30–46.98 | A | The pounce lands; the prey is taken inside the move, never shown crushed | pull back a little, impact shake |
| 46.98–49.30 | H | You lower the shoe and put it down on the runner; the skirting board is empty | tilt down following the shoe |
| 49.30–51.80 | H | The camera rises to the table; the button pops in | rise and settle, fov 42 → 34 |
| 51.80–55.54 | H | Your thumb comes in over the dome, stops a centimetre short, hesitates, lifts; the dome warms up | slow push, fov 34 → 31 |

Frame 1 and frame 1671 are the same macro shot, so the loop is invisible.

## Checks (all run on the final world)

| Check | Result |
|---|---|
| Contact — pass-throughs (**props included**) | **0** of 1671 frames |
| Contact — IK failures | **0** |
| Contact — floating / below-ground | **0** |
| Occlusion — subject blocked | **0** |
| Near-plane clipping | **0** — closest geometry 0.048 m, near plane 0.03 m. The 158 proximity warnings are the intentional macro shots (spider face, mosquito, web) |
| Subject out of frame | 18 frames of 1671 (1.1 %), all inside the two 0.3 s fast moves between the two resting mosquitoes |
| Pace (`pace_check.py`) | **OK** — 63 changes over 55.71 s = 1.13/s; longest gap 1.41 s (limit 1.5 s) |

## Notes from the build

- The camera's near plane is 0.03 m, so the whole lake-wall cluster is built about 3.2× life-size;
  the spider and the mosquitoes stay in true relative scale to each other.
- The crop field keeps a 0.62 m corridor clear along the camera's dive, or a leaf passes through the lens.
- The hallway's side table was raised to a 1.02 m console so the button sits inside the host's
  0.555 m arm reach, and the button was moved to the near corner so you stand clear of the table.
