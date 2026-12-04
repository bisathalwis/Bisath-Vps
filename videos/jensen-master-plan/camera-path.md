# Jensen's Master Plan: camera path (Stage 3)

One continuous camera for 74.3 s. There are no hard cuts: each of the 7 world changes is hidden inside a white flash or a dark dip while the camera keeps moving. The camera move is Hermite-smoothed, with motion blur and a light handheld float. Times follow the approved natural voice (`build/events.json`).

| Time | World | Camera move | Join out |
|---|---|---|---|
| 0.0–6.2 | **A. Sunset gold-rush valley** | Frame 1 is eye to eye with Jensen and the glowing card, under the title. Pull back and swing left to the robot race, track the robots, then low at the finish ribbon as the gold robot breaks it on "race". | WHITE at 6.18 |
| 6.2–23.7 | **B. 1993 street at blue hour** | Wide on the neon diner, then glide to the window booth: napkin sketch, then a close-up as the chip flops. Tilt to the draining CASH gauge, then the lifebuoy drop. Top-down on the poker chips, then pull out to the rooftop counter (1,000,000) and the boxes. Cross the street, through the kid's window, and push into the TV. | WHITE at 23.67 |
| 23.7–28.2 | **C. Inside the chip** | Drop from above the worker grid to Jensen, then a low sweep across ~900 tiny workers doing sums, then rise and tip down between the rows. | DARK at 28.2 |
| 28.2–38.5 | **O. Office, 2006** | The CUDA launch screen, then dolly right to the scientist and the screens, then the money flying, then through the glass wall to the boardroom. Push in to the investor ("Game chips? For science?") and into his dark suit. | DARK at 38.5 |
| 38.5–46.2 | **B. 2012 bedroom** | Wide on the student and monitor (labels ticked), dip to the PC with two glowing cards, back up for the contest leaderboard and trophy, then push into the monitor. | WHITE at 46.16 |
| 46.2–54.0 | **D. Sunny coast road** | Aerial of the coast road, swoop down, ride alongside the car, close on the gold box, crane up to the tiny lab, then Jensen with the box ("...yourself"). Push through the dark doorway. | DARK at 54.0 |
| 54.0–60.4 | **H. Server hall** | Walk up the aisle; the chat bubble pops ("Hello, world!"). Rise high over endless racks that pulse gold on "your chips". | WHITE at 60.37 |
| 60.4–74.3 | **A. Valley (ending)** | Aerial of the rush to the hills, the diggers at the mine, then the SHOVELS stand hand-off. Pan to the value board climbing to $5 trillion, fireworks, then settle back on the card in his hand. The last frame equals frame 1, so the video loops. | loop |

Checks run on every 6th frame (372 frames):
- No camera clipping into geometry.
- The only occlusions: a robot passes behind Jensen for 0.2 s, and a finish-line post at 5.0 s.

Facts on screen:
- The value board milestones are all real: $1T (2023), $2T and $3T (2024), $4T and $5T (2025).
- Calendars read 1993, 2006 and 2012. No real logos or faces are used. The only quoted words are the narration and two fictional characters (a kid and an investor).
