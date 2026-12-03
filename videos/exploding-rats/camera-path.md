# Camera path: three worlds, two hidden joins, no hard cuts

- **Joins:**
  - **Dark dip at 12.7 s:** the camera pushes into the shadows of the crate of rats and rises out of the coal shadow in the boiler room.
  - **White flash at 22.2 s:** the boiler blast whites out, and the camera descends out of the white over the war school.
- **Everything else is a physical move:** whips, pushes, cranes and fly-throughs. The camera goes in through a window, down a corridor and back.
- **Smoothing:**
  - The path is a speed-limited Catmull-Rom spline, held separately for each join segment.
  - It is Gaussian-smoothed (σ 0.09 s) and has a gentle handheld float.
  - Turns are kept under about 170°/s, except at the dark-join cut.
- **Motion blur:** 4–16 sub-frames per frame, switched off within 0.05 s of a join.
- **Loop:** the last frame is a close-up of the rat on a tray under a lamp, which matches frame 0. The rat winks on "and it still worked".

| Time | Words | Shot | Move | Open loop |
|---|---|---|---|---|
| 0.0–3.7 | "a bomb… out of a dead rat" | Extreme close-up of a dead rat (X eyes) on a metal tray under a desk lamp | Slow pull-back reveals the bench, the blueprint and the "MOST SECRET" clipboard | Why a rat? |
| 3.8–6.6 | "Rather clever…" | The boffin, proud, glasses glinting | Whip, then a push-in | What's the trick? |
| 6.8–10.9 | "stuff a rat… stitch it shut" | P.E. putty slides into the belly, then the needle stitches it shut | Whip back, then a slow push-in | — |
| 11.1–12.7 | "sneak it into a German factory" | The rat is flicked into a crate of rats | Follow, then push into the dark crate | **Dark dip** |
| 12.7–14.4 | "drop it by the coal" | Boiler room: the rat drops onto the coal | Rise out of the coal shadow, settle on the rat | — |
| 15.1–17.9 | "finds a dead rat. What does he do?" | The stoker walks over, frowns, then shrugs at the camera | Crane, then a push-in on the shrug | (the viewer guesses) |
| 18.0–19.4 | "shovels it into the fire" | Shovel, toss, the furnace door, a fire flare | Follow into the glow | — |
| 19.8–22.2 | "the steam boiler blows up… from the inside!" | Gauge spins, boiler shakes and bulges, rivets pop, steam, then a fireball | Pull back | **White flash** |
| 22.2–27.0 | "a hundred rats… shipped off to Germany" | Out of the white, high over the war school; a soldier pushes the cart with the crate | Descend and crane down to the crate | — |
| 27.2–29.3 | "the Germans found the crate first" | The officer arrives; the lid is pried off; the crate is full of rats | Push-in | It failed? |
| 29.4–31.6 | "full of explosives!" | Officer close-up, sweating, holding a rat by its tail | Push-in | Panic |
| 31.7–33.9 | "failed… or had it?" | Rise over the crate and the courtyard | Crane up | **Twist coming** |
| 34.2–38.2 | "panicked… display… top military schools" | The officer runs; in through a window to the lecture hall: blackboard "ACHTUNG! SPRENGRATTE", the rat on a velvet pedestal, cadets gasping | Fly-through | — |
| 38.6–41.2 | "searched everywhere" | Down the corridor into the boiler house; soldiers with torches in the coal | Glide | — |
| 41.3–43.7 | "Check every rat!" | The officer raging and pointing; a soldier holds up a (live, ordinary) rat | Push-in | — |
| 43.9–46.8 | "hunting rats… that didn't even exist" | Low shot: an ordinary live rat sniffs back at them | Low dolly | Irony |
| 47.1–51.1 | "worth more than if they'd worked" | Back up the corridor to the display | Glide | — |
| 51.4–54.7 | "Not one rat ever exploded… and it still worked." | The display rat under the lamp; it opens one eye and winks | Slow push-in to the frame-0 framing | **Loops to the hook** |
