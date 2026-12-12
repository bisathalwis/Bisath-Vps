# Camera path: They Laughed at His Rocket (episode 17)

The camera is one continuous flow, with no hard cuts. Every jump between places hides inside a **whip** smear (a motion-blur pan) or a **white flash**. All times are voice times (`build/audio/vo/events.json`, 63.54 s). The camera keys and joins live in `build/lib/world.js`.

**New from this episode (your standing rules):**
- **Captions on top:** the word-by-word captions sit at about 20 % of the frame height. Fact tags, the flight timer, the BANNED stamp, the corner tag and the closing question all sit in the lower half.
- **Ultra-realistic world:** a physical sky with lighting taken from it, textured ground, wind-blown grass, bare March trees and pines, haze, real materials (steel, aluminium, wood grain, paper, ceramic, concrete).
- **Alive acting:** you and the professor keep breathing, shift your weight between your feet, drift your heads and dart your eyes. Gestures blend in with a small overshoot instead of snapping, and laughs shake the chest and shoulders.

**Places**
- **F:** a farm field in Auburn, March: dry grass, the last patches of snow, a cabbage patch, two farmhouses, a dirt road. Dusk for frame 1 and the ending; daylight for 1926 and 1929.
- **B:** a 1920s classroom (the balloon).
- **S:** space: a planet with clouds, stars and the galaxy band.
- **D:** the desert near Roswell, New Mexico: a lattice tower and mesas.
- **A:** a launch pad in July 1969: a plain white three-stage rocket (no flags, no logos) and a red lattice tower.

| Time (s) | Join in | Shot | Move |
|---|---|---|---|
| 0.00 | (loop) | Frame 1 at dusk: you laugh in front; the professor points at the Moon by his rocket | Slow push past you toward the Moon |
| 5.55 | whip | You, the loudest; the paper stack grows (5.9) | Close, slow push |
| 7.10 | — | "No air? What does it push on?": you push on empty air, then shrug | Hold |
| 9.62 | whip | Your newspaper, eyes peeking over; 1920 tag | Push in on the quoted line |
| 12.45 | whip | The giant ladle pours wooden letter blocks into the bowl | Slow push down |
| 15.75 | white flash | The classroom: you hold a balloon | Slow push |
| 18.95 | — | Let go, in slow motion (world at 0.35× until 20.6) | The camera chases the balloon to the right |
| 22.89 | whip | Space: the rocket flies over the planet; FIRE / ROCKET arrows | Tracks alongside the rocket |
| 26.50 | whip | 1926, daylight: the professor at the stand | Wide, slow drift |
| 28.00 | — | Ignition: the top-mounted motor lights; smoke | Hold |
| 30.62 | — | Lift-off: the 2.5 s flight (timer in the lower half) | Tilts up with the arc, follows it down |
| 33.12 | — | It lands in the cabbages | Settles on the patch |
| 33.72 | whip | You hold up a cabbage, laughing harder | Close |
| 36.76 | whip | 1929: the bigger rocket roars off (38.26) | Tilts up after it |
| 38.84 | whip | The neighbours' windows light up; the police car rolls in | Wide pan along the road |
| 40.22 | whip | The empty stand; BANNED stamp (40.81) | Slow push |
| 42.16 | whip | "Banned! Told you!": you, fist up | Close |
| 43.73 | white flash | The desert: three launches, each higher (45.15 / 45.99 / 46.93) | Tilts up, wider each time |
| 47.94 | white flash | July 1969: the giant rocket lifts off (slow motion 50.21 to 51.8) | Low wide, tilts up toward the Moon |
| 53.55 | whip | Dusk: the slip flutters down onto your stack and lands (55.64) | Push in on the slip |
| 57.80 | — | Over to you reading it | Glides from the stack to your face |
| 60.62 | — | "Forty-nine years late": the stack tips over | Hold |
| 62.02 | — | You look at the camera: the question | Push in |
| 63.38 | whip | Back to frame 1 (the loop) | |

**Checks**
- **Focus:** `node render.js check` on every 5th frame found 0 focus problems, with the "under caption" zone moved to the top.
- **Contact:** the contact pass on all 1906 frames found 0 SINK and 0 FLOAT, with the alive layer on.
- **Negative test:** a deliberate 5 cm sink fails as it should ("you SINKS 4.6 cm below the ground").
