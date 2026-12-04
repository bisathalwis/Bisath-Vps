# Netflix's Master Plan: camera path (Stage 3)

## v2 (81.0 s): cold open, loop and a more energetic camera

**Cold open, 0–5.2 s, Dallas boardroom.**
- Frame 1 is low between Reed and Marc. In one frame you see the mint CD envelope standing on the table, the "$50M" price card on the sliding folder, the Blockbuster boss and his colleague, and the city through the glass, under the title "THEY COULD'VE BOUGHT NETFLIX FOR $50M".
- The camera rides the folder across the table. On "They tried not to laugh" it pushes into the boss with a growing dutch tilt.
- A white flash leads into "You're Reed Hastings".

**Ending, 77.9–81.0 s.** Out of the OPEN-sign flash, the camera is back in the boardroom, close on the mint CD envelope ("...a CD in an envelope"). It pulls back to exactly the frame-1 shot, so the video loops on the same image.

**More energy everywhere:**
- Every shot now has a keyed dutch tilt (roll ±3–9°). The tunnel does a 36° barrel roll.
- There's a quick 8 % zoom punch on each story hit: the stamp, the "no", the crash, play, the banner drop and others.
- Hook shots are tighter: the CD, the customer, the remote and the clapper.
- The hook now arcs round Reed instead of holding still.

**"Capture everything important":**
- Every key object is listed per beat in `world.js` (`fc(...)`), 30 of them, from the envelope, CD and receipt to the signs, folder, boss, chart, remote, icons, banner, clapper, phone, board edges and OPEN sign.
- The frame-by-frame check (`render.js check`, all 2,431 frames) confirms each one is:
  - inside the frame;
  - not under the caption or title;
  - not blocked by anything.
- **Result:** clean, except one frame where the flying envelope touches down behind the porch rail it lands on.
- No whip pans: away from the hidden joins the view never turns faster than about 85°/s.

The table below is v1's story path. In v2 it starts 5.22 s later; the shot list is the same, with the moves above.


One continuous camera for 75.8 s. There are no hard cuts: each of the 12 world changes is hidden inside a white flash or a dark dip while the camera keeps moving. The camera move is Hermite-smoothed, with motion blur and a light handheld float. Times follow the approved natural voice (`build/events.json`).

| Time | World | Camera move | Join out |
|---|---|---|---|
| 0.0–5.2 | **A. "Video Giant" megastore plaza (day)** | Frame 1 is eye to eye with Reed and the mint envelope, under the title. A slow push in, then a whip up to the giant purple-and-orange store and its sign as 9,000 map pins pop on "giant". | WHITE at 5.17 |
| 5.2–14.4 | **B. 1997 seaside town, golden hour** | Reed and Marc at the blue mailbox: the CD, the envelope, into the chute. Follow the envelope as it flies over the rooftops. It lands on a porch doormat; they open it, the CD shines, high-five. Push into the shine. | WHITE at 14.38 |
| 14.4–19.1 | **C. Startup office, 1998** | Over Reed's shoulder on the "MOVIES BY MAIL" CRT. Pull back and up over the team, then glide to the front window as envelopes fly out like birds. | DARK at 19.11 |
| 19.1–26.3 | **D. Video store** | Behind the counter on the angry customer and the long late-fee receipt. Rise to the LATE FEES sign as Reed's stamp shatters it, then ONE MONTHLY PRICE pops in. Drift to the due-date calendar as the pages fly. | DARK at 26.28 |
| 26.3–38.3 | **E. Dallas glass tower, 2000** | Fly between towers into the 60th-floor boardroom. Over Reed's shoulder for the $50M folder, push in on the boss trying not to laugh, hold on "no". Then push past him, out through the glass behind him, to the DOT-COM STOCKS line as it rises and crashes. | DARK at 38.3 |
| 38.3–41.9 | **C. The same office, 2001 (grey)** | From the back corner: two of six workers carry boxes out. Glide to Reed's desk and push into the slow loading bar. | WHITE at 41.9 |
| 41.9–44.7 | **F. Inside the internet** | Accelerate down a light tunnel through glowing 1999, 2003 and 2006 gates. | WHITE at 44.66 |
| 44.7–50.2 | **G. Living room, 2007** | Come out of the TV screen facing the family on the sofa. Press play and the TV light washes over them. Rise to three floating icons over the sofa (envelope, store, hourglass), each crossed out. | DARK at 50.19 |
| 50.2–53.4 | **A. The megastore at dusk, 2010** | From across the parking lot: the windows go dark one by one, the sign flickers, a STORE CLOSING banner drops. Crane to the map as the pins blink out. | WHITE at 53.42 |
| 53.4–60.0 | **H. Film studio, 2013** | Glide past a wall of other people's shows as it switches off. Swing to a made-up thriller set: the clapper snaps and the cameras dolly in. Push into the set light. | WHITE at 59.98 |
| 60.0–68.3 | **I. Night city, today** | Start over a viewer's shoulder on her phone. Pull back and rise over the city to a giant counter rolling to 325,000,000+. It flips to "$50,000,000: what they wouldn't pay", then rolls up to "$ HUNDREDS OF BILLIONS". | DARK at 68.32 |
| 68.3–72.7 | **J. Pine-forest town in Oregon, dusk** | Descend from above the pines to the last little video store and push into its flickering OPEN sign. | WHITE at 72.68 |
| 72.7–75.8 | **A. Plaza (ending)** | Settle back on Reed and the envelope. The last frame equals frame 1, so the video loops. | loop |

Checks run on every 3rd frame (759 frames):
- No camera clipping into geometry.
- No whip pans. I rebuilt three sets so the camera never has to turn around:
  - the office window is on the front wall;
  - the boardroom has glass behind the boss;
  - the "no" icons float over the sofa.
- The fastest turns are about 75°/s, during the envelope landing and the push into Reed's loading bar.
- Occlusions happen only where the camera has deliberately left the characters, for example while flying out of the tower or pushing into a screen.

Facts and likeness rules:
- Calendars and labels read 1997, 1998, 2000, 2001, 2007 and 2013, matching the script.
- Reed, Marc and the Blockbuster boss are stylised 3D look-alikes, never photoreal. The boss only reacts and never speaks.
- No real logos or brand colours appear. The stores are a made-up "Video Giant" and a plain "VIDEO" shop. All film and show titles are made up.
- The only words spoken are the narration and one made-up customer ("Late fees?! Again?!").
