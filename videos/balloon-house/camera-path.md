# How Many Balloons to Lift a House? Camera path (Stage 3)

**The camera:** one continuous camera for 51.2 s, with no hard cuts.
- Four world changes are hidden inside a white flash or a dark dip while the camera keeps moving.
- The move is Hermite-smoothed, with motion blur, a light handheld float and a small dutch tilt on every shot.
- There's a quick zoom punch on each story hit (10 g, BRICKS, ROOF, ~100 TONNES, 10,000,000, 75 m, 19 YEARS, lift-off, the gust, 2011, ~300, 10,000 FT, the poppers).
- Times follow the approved natural voice (`build/events.json`).

**The 3D world (all our own designs, no logos or brand colours):**
- **"You":** a made-up 3D homeowner in a blue tee. During the 19 years you grow a full beard that turns long.
- **Your house:** a mint painted-brick two-storey with a coral roof, a round dormer window, a yellow door and a porch with a ship's wheel.
- **The town:** a vibrant pastel suburb with a church spire and a 20-storey tower.
- **The 2011 set:** a desert airfield at dawn with a made-up crew in hard hats and no channel shown. The small one-room house has its own design: a cream box with a blue roof and a red door.

| Time | World | Camera move | Join out |
|---|---|---|---|
| 0.0–6.4 | **A. Your street, the balloon party** | Frame 1 is already moving, under the title: a 15,000-balloon rainbow cloud above your house as it tears loose. The camera rushes up the strings, rolling (up to 24°) up into the balloons. | WHITE at 6.38 |
| 6.4–10.6 | **A. Your front lawn** | Close on you holding one red balloon tied to two sheets of paper. The paper floats up and a "10 g" tag pops in. | (none: the whip pan to the house) |
| 10.6–15.5 | **A. The house, x-ray** | Whip pan to the house (the fastest turn in the video, 103°/s). The walls go see-through: BRICKS, ROOF, FRIDGE and BATHTUB light up one by one. The house hops onto a giant scale and the readout slams to "~100 TONNES". | (none) |
| 15.5–24.6 | **A. Over the town** | Balloons stream out of every window as the counter rolls to 10,000,000. Pull back and rise as the cloud swells. A 75 m tape drops down its side, and a 20-storey tower appears next to it: the cloud is bigger. | WHITE at 24.62 |
| 24.6–29.4 | **A. The porch** | Three-quarter views of you on the bench, blowing up balloon after balloon. Calendar pages fly off, the year rolls to 2045 and your beard grows long: "19 YEARS". | (none) |
| 29.4–34.6 | **A. Lift-off** | Pull straight out between the porch posts as the house tears free. A wide view as it rises over the town, then square on as you crank the useless wheel. The gust swings the house past the church spire and the birds scatter. | DARK at 34.64 |
| 34.6–46.1 | **B. Desert airfield at dawn, 2011** | Down from the sky to the crew tying ropes ("2011"), then the tiny house. Look up at the ~300 pastel weather balloons. The house rises through the clouds as the altimeter spins to 10,000 FEET. | WHITE at 46.1 |
| 46.1–51.2 | **A. Your street, the party** | Out of the flash: the party, with cake, bunting, poppers and confetti. The camera rises back to the balloon cloud. The last frame IS frame 1, so the video loops on "Ten million balloons". | loop |

## "Capture everything important"

Every key object is listed per beat in `build/lib/world.js` (`fc(...)`), 26 checks:
- the house, party, kid's popper, cloud and strings;
- the red balloon, paper and you;
- the house again, fridge, bathtub, readout, cloud, tape, tower top and cloud side;
- you again, the calendar, house, wheel and spire;
- the crew, tiny house, weather balloons, rising house and altimeter.

The frame-by-frame check (`render.js check`) ran on every 3rd frame (512 frames). It confirms each object is:
- inside the frame;
- not under the caption or title;
- not blocked by anything.

**Fixed in this pass:**
- **The camera brushed a porch post at 29.3 s.** It now leaves the porch straight out between the posts.
- **Whip on leaving the porch.** The keys are spread out, so it's down from 142°/s to 75°/s.
- **"19 YEARS" tag cut at the frame edge.** It's now anchored on screen.
- **"~300" tag hidden behind the balloons.** Tags now always draw on top.
- **"~100 TONNES" readout clipped and behind the mailbox.** The camera pulls back and the mailbox has moved.
- **A flickering arm while you blow up balloons.** Fixed.
- **The beard.** It's now a real full beard plus a long beard, not a plank.

**What's left is minor:**
- In the x-ray, window trims cross the fridge and bathtub for a few frames (they still show through the glass).
- Single edge frames at 5.5, 26.4, 31.5, 38.1, 43.9 and 47.3 s, each just as something enters or leaves the frame.
- The strings sit under the "10 MILLION" caption at about 5 s.

No camera clipping. Away from the hidden joins and the scripted whip pan, the view never turns faster than 85°/s.
