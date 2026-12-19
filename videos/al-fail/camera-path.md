# What If I Failed My A/L Exam? Camera path (Stage 3)

Vertical 1080×1920, 30 fps, 49.47 s, loops. One continuous camera. Places change only inside a whip smear, a white flash or a dark dip (no hard cuts). Captions are on top. Every time below is in seconds.

## Places
- **H, our house and garden:** a red polished veranda, white pillars, a clay-tile roof, the armchair, the wall clock, coconut palms, hibiscus, the dog kennel, the boundary wall, and the neighbour's house and drive. It is day until 21.4 and night after that (moonlight plus the veranda bulb).
- **R, your bedroom:** from episode 18, lit by moonlight. The dog is asleep on your pillow.
- **X, a giant exam hall:** 792 desks with students in white shirts, tall windows and ceiling fans. A glow tile and the paper on each desk light up red, green or gold.

## Shots and joins
| Time | Place | Camera | What happens | Join out |
|---|---|---|---|---|
| 0.00 | H yard | Low at your face; a slow drift in | Frame 1, in slow motion: a slipper tumbles toward the lens and speeds up. You duck, the F F F sheet over your head. | |
| 2.95 | H | A push past you to the doorway | Amma raises the other slipper: "Amma just found out". | |
| 5.05 | H | It snaps out to a high, wide shot | The slipper leaves the door, swings left round the pillar and curves back. | |
| 5.95 | H | It settles on you, with a shake | BONK: a spark, and a bump pops up. You rub your head; Amma looks smug. | whip 6.42 |
| 6.42 | H veranda | A slow push on Thaththa | He sits back with his feet on a footstool, behind DAILY NEWS. He folds the paper (8.65 to 10.8). It drops to show his deadpan face. | whip 11.78 |
| 11.78 | H | A close-up of you | "That's worse": your bump, a worried face. | whip 12.58 |
| 12.58 | H, boundary wall | Over your shoulder, pushing in | Tag 10 MINUTES LATER. The aunty pops up over the wall with binoculars (14.17). You turn (15.87). Her binoculars sink behind the wall, and she lifts the framed A A A over her head with both hands (16.45 to 16.9). | |
| 19.24 | H, her side | It swings over the wall, behind her drive | A silver car rolls in under the camera and stops behind her stool. It sparkles. Tag + A CAR. | whip 20.22 |
| 20.22 | H, front door | Behind you, looking at the door | A pillow flies out, then your bag. BANISHED: Amma points at the kennel. | dark 21.4 |
| 21.40 | H at night | A slow push to the kennel | You sit in the dog house with your pillow; your bag is outside. | whip 23.84 |
| 23.84 | R | A push to the bed | The dog is asleep on your pillow. At "twist" (25.6) one eye opens. | white 26.35 |
| 26.35 | X | It starts with you in the aisle | | |
| 27.2 | X | It cranes up and back over the rows | The counter runs 0 → 269,613, SAT THE 2023 A/L. | |
| 31.66 | X | A slow drift | Red desks (≈ 1 in 3): ≈ 96,000 DIDN'T QUALIFY, then ≈ 1 IN 3. | |
| 36.2 | X | | The rest turn green. At 37.6 most green dims, and the seats glow gold: ≈ 1 IN 4. | |
| 39.6 | X | It cranes back down to you | You shrug at "anyway" (the one like nudge: 👍 IF YOU'D SIT IT AGAIN). One finger up: UP TO 3 TRIES. | dark 44.08 |
| 44.08 | H at night | Wide on the kennel; the lit door behind | Dinner slides in on a steel plate. Amma at the door throws the other slipper (45.75). It goes wide right and curves into the kennel. | |
| 46.75 | H | A push in to you, with a shake | BONK, bump two. You rub your head and look at us: "What would your Amma do?" Tag 👇 TELL US. | white 48.95 |
| 48.95 | (loop) | | Through the white flash to frame 1, the slipper flying at the lens. | |

## Checks
- Contact check (`node render.js check`, every 3rd frame), now with **every prop counted too**: slippers, sheet, newspaper, binoculars, frame, bag, pillow, plate and car. An earlier version of this page said 0 SINK while the props were left out of the check. That was wrong: the props were clipping, and they are now checked.
- A hand on the prop it holds is reported as GRIP, not as a pass-through. A grip-reach check also flags any hand that misses its prop by more than 5 cm.
- Fixed:
  - The car drove through the aunty's stool. It now stops behind her.
  - The bonk slipper went into your hair.
  - Held slippers poked into Amma's head and shoulder. They now stick out of her fist, away from her body.
  - The A A A frame popped in through her hands. It now rises from behind the wall into her grip.
  - The newspaper rested in Thaththa's arm.
  - The pillow went into the kennel and below the ground.
  - The bag went into you.
  - The plate went into your legs.
  - Earlier fixes: Thaththa's chair cushion, and the 6 mm floor gap.
- Full-check result (495 frames, props included):
  - **0 pass-throughs.**
  - What is left are 1–3 point touches:
    - the newspaper's corner resting on Thaththa's forearm;
    - the binoculars against the aunty's glasses and fingers;
    - the slipper at the instant of the bonk.
  - 69 frames have a hand gripping its prop (GRIP).
  - 0 CLIP.
- Grip reach: every hand is within about 6 cm of its prop. Thaththa's folding hand used to miss by up to 17 cm; it now slides along the page.
- I re-checked these after the full run, with targeted checks and stills:
  - the opening slipper, which moved off your hand;
  - the newspaper fold.
- Overlays sit low (at 0.62 or 0.8 to 0.9 of the height), clear of faces. The captions are at the top.
- Made-up family and neighbour; no real people, logos or brands. The newspaper is a generic "DAILY NEWS".
- The numbers on screen are the script's sourced figures: 269,613 sat the 2023 exam; ≈ 96,000 didn't qualify; ≈ 1 in 4 of those who pass get a state university seat; up to 3 attempts. I'll re-check them at Stage 4.
