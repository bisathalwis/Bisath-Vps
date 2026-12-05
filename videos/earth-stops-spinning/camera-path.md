# What If the Earth Stopped Spinning? Camera path (Stage 3)

**The camera:** one continuous camera for 43.4 s, with no hard cuts.
- Three world changes are hidden in a white flash or a dark dip while the camera keeps moving.
- The move is Hermite-smoothed, with motion blur, a light handheld float and a small dutch tilt on most shots.
- There's a quick zoom punch on each story hit:
  - the press, the launch, 1,670 KM/H, faster than sound;
  - WRONG, spinning, STOP, the fling, you, cars, the oceans;
  - ×3, tornado, NO, the twist, slowing, the Moon, brake;
  - 70 million, 23.5 hours, the clam, the layer.
- A shake lands on each stop: the press, "Stop the planet" and the landing after "No."
- Times follow your approved ElevenLabs voice (`build/events.json`).

**Riding along:**
- The camera's "up" is the yard's "up" whenever it's down in the yard, so the planet's turn can't be felt there. That is the point of "you can't feel it, because you're spinning too".
- The clouds don't turn with the planet, so you see them stream past.
- When the camera pulls out to space, it stops riding along and you see the planet turn with your house on its rim.

**The 3D world (all our own designs, no logos, flags or brand colours):**
- **"You":** the same made-up homeowner in the blue tee as in episodes 1 and 2, with the same mint-and-coral house.
- **The tiny planet:**
  - your backyard sits on its equator, so it moves east as the planet turns;
  - oceans, land, trees, little houses, a ring of clouds and a glowing atmosphere, with space and stars around it;
  - a big red STOP button on a striped post (made up);
  - garden chairs, a table, a beach ball, plant pots and your car, none of them bolted down;
  - a wall of ocean water that rolls in over the horizon after the stop. Its size is speculative, so no numbers are shown for it.
- **The Moon:** above the planet, with the ocean bulging towards it and a dotted "pull" line between them.
- **70 million years ago:** a warm, shallow sea with sand, moving light patterns, light shafts, coral, sponges and fish.
  - A reef of tall, cone-shaped fossil-type clams with ribbed, layered shells. This is our own stylised take on a rudist clam.
  - One clam splits open, and its cut face shows fine growth layers, one a day.

**Labelled, not hidden:**
- The planet is drawn tiny and turns slowly on screen so you can see it move. The real speed is in the tags ("1,670 KM/H AT THE EQUATOR").
- The wind chart uses the radar-measured tornado record (~500 km/h) against 1,670 km/h. The bars are drawn to scale.

| Time | World | Camera move | Join out |
|---|---|---|---|
| 0.0–7.15 | **P. Your backyard, then the sky** | Frame 1 is already moving, under the title: your fist is raised over the STOP button. You slam it (1.4 s): a red flash, a shake, "STOP!". The ground halts and you shoot east out of the yard; the camera chases you through the sky with speed streaks. "1,670 KM/H AT THE EQUATOR" rides alongside. On "Faster than sound!" a vapour cone and a shock ring burst round you. | WHITE at 7.15 |
| 7.15–14.7 | **P. Your backyard, riding along** | Back on the lawn, you shrug: "STANDING STILL?". "WRONG!" and the camera pulls out into space: the planet turns, your house rides on its rim, the clouds stream past, a yellow spin arrow, "1,670 KM/H". It swoops back down and rides along with the yard as you wave. | (none) |
| 14.7–20.8 | **P. The stop** | "STOP!" and a shake. You grab the button post. Chairs, the table, the ball and the plant pots fly east. You lose your grip and fly off; your car launches off the drive and flies past the camera. The camera turns west: a wall of ocean water rolls in over the horizon. | (none) |
| 20.8–25.7 | **P. The wind** | A whip round: trees bend, wind streaks and leaves fly. A chart: STOPPED EARTH WINDS 1,670 KM/H, a "×3" sticker, then the tornado bar fills to ~500 KM/H. | (none) |
| 25.7–33.0 | **P. The twist, then space** | "?" over the empty lawn. "NO.": everything drops back into place and you land with a bump. On "here's the twist" the camera whips out to space. The planet spins again: "SLOWING DOWN / DAYS GET LONGER". The Moon rises above it: "THE MOON". The ocean bulges towards it along the pull line: "BRAKE". | DARK at 33.0 |
| 33.0–40.9 | **C. 70 million years ago** | Down over the reef: "70 MILLION YEARS AGO". Pushing in on one clam: "23.5 HOURS / ONE DAY". Close on its ribbed shell. It splits open, and the cut face shows the fine layers: "1 LAYER = 1 DAY". A glow counts up the layers: "372 DAYS IN A YEAR". | WHITE at 40.9 |
| 40.9–43.4 | **P. Your backyard** | You stand by the button. The comment prompt "WHAT SHOULD WE TRY NEXT? 👇" is drawn in the render and gone before the loop point. Your fist rises over the button, and the camera settles into frame 1. The last frame IS frame 1, so the video loops on "Stop the Earth". | loop |

## "Capture everything important"

Every key object is checked per beat in `build/lib/world.js` (`fc(...)`). The check sampled every 5th frame across the timeline, 261 frames in all. Each check confirms the object is on screen, not hidden behind anything, and clear of the title and captions.
- **The backyard and the hook:** you at the button, the button, flying you, you standing.
- **The stop:** the house on the turning rim, you riding along, you holding on, the car, the ocean wave, you landing.
- **Space and the reef:** the Moon, the reef, the clam, the cut face's layers.

**Result:** 0 problem frames out of 261.
