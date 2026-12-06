# What If You Stood on the Moon Without a Suit? Camera path (Stage 3)

**The camera:** one continuous camera for 52.1 s, with no hard cuts.
- Eight world changes are hidden inside white flashes or dark dips while the camera keeps moving:

  | Time | Join |
  |---|---|
  | 9.40 | white (into your blood) |
  | 12.70 | white (back to the Moon) |
  | 15.30 | dark (the night side) |
  | 17.75 | white (back to you) |
  | 23.85 | white (into your lungs) |
  | 30.65 | white (back to you for the countdown) |
  | 34.35 | dark ("Lights out" into the 1960s lab) |
  | 48.40 | white (back to the Moon, into the loop) |

- The move is Hermite-smoothed, with motion blur and a small dutch tilt on most shots.
- Story hits get a quick zoom punch: MOON, NO SPACESUIT, 15, FIRST, BOILS, FREEZES, BLOOD, WON'T, PRESSURE, HOTTER, 130, FREEZE, SLOWLY, RULE ONE, OUT, TEAR, NO AIR, OXYGEN, FIVE, TEN, FIFTEEN, HAPPENED, 60s, LEAK, CHAMBER, 15, MEMORY, BUBBLING, AIR, FINE, SUIT.
- A small shake hits when the timer pops, when the lungs tear, and when the hose pops loose.
- Times follow your approved voice (`build/events.json`, 52.08 s).

**The 3D world (all our own designs):**
- No logos, no flags, no agency names on anything, and no real people's likenesses.
- **"You":** the host character, with the same look as the look test, unchanged. Black shirt, coffee mug, no suit.
- **The timer:** a "TIME LEFT AWAKE" card. It pops up big at "15 seconds", rides in the top corner through the Moon, blood and night scenes, then moves to the middle for "Five... ten... fifteen". It counts **time awake**, not time alive, as in the script's facts.

**The sets:**
- **M. The Moon:** a grey cratered plain, a black starry sky and our own painted Earth.
  - **Our own lander:** a round white cabin on four legs, a gold-foil skirt, an open door, a porch and two steps.
- **X. Inside you:**
  - a red blood vessel with the cells streaming past;
  - your lungs (stylised);
  - a small vessel that the O₂ bubbles leave.
- **N. The night side:** blue Earthshine, frost spreading over the dust, a thermometer.
- **L. A 1960s test lab:** a lino floor, mint walls and a big steel vacuum chamber, cut away so we can see in.
  - **The tester:** a bulky white suit with a gold visor; **no face is ever shown**.
  - **The technician:** a made-up person at a mint console with a "SUIT PRESSURE" dial and a red lever.

| Time | World | Camera move | Join out |
|---|---|---|---|
| 0.0–9.4 | **M. The Moon** | Frame 1 is already moving under the title: you walk out of the lander door with your coffee. Down the steps, your foot leaves a print in the dust. A push in as you pat your shirt ("NO SPACESUIT!"). The timer pops up big ("0:15") and shrinks into the corner. A swing across the front of you: "BOIL?", "FREEZE?", "???". Then close on your mug: the coffee bubbles ("IT BOILS!") and turns to floating ice ("...THEN FREEZES!"). | WHITE at 9.40 |
| 9.4–12.7 | **X. Your blood vessel** | We fly down the vessel with the red cells streaming past: "YOUR BLOOD". "BOIL?" gets crossed out. A ring of blue arrows squeezes in: "PRESSURE / KEEPS IT LIQUID". | WHITE at 12.70 |
| 12.7–15.3 | **M. The hot ground** | Low by your feet: the dust glows orange and you hop from foot to foot. A thermometer pops up and climbs: "+120 °C / HOTTER THAN BOILING WATER". | DARK at 15.30 |
| 15.3–17.75 | **N. The night side** | Out of the dip: frost spreads over the blue dust ("AT NIGHT?"). Push in as the thermometer falls: "−130 °C / AT NIGHT". | WHITE at 17.75 |
| 17.75–23.85 | **M. You** | You wag a finger and "FREEZE?" gets crossed out. A wide shot of you, the lander, the black sky and the Earth ("Space is empty..."). Heat waves drift off you very slowly ("HEAT LEAKS OUT / ...SLOWLY"). One finger up ("RULE 1: BREATHE OUT!"), then close on your face as you blow out a puff. | WHITE at 23.85 |
| 23.85–30.65 | **X. Your lungs** | Your lungs swell bigger and bigger ("HOLD YOUR BREATH?"). A red crack and a flash: "LUNGS COULD TEAR!" They go flat ("NO AIR"). We move in to a small vessel, and "O₂" bubbles leave the blood and float away: "O₂ LEAVES YOUR BLOOD". | WHITE at 30.65 |
| 30.65–34.35 | **M. The countdown** | The timer moves to the middle: 0:10, 0:05, 0:00, "LIGHTS OUT". A slow push in on you while the frame tilts. Your eyes close and the picture fades to black. | DARK at 34.35 |
| 34.35–48.4 | **L. The 1960s lab** | Out of the dark, high and wide over the lab: "TRUE STORY". Push in on the tester ("1960s / SPACESUIT TEST"). The hose pops off the suit and whips around while the air hisses out: "LEAK!" Pull back to the whole chamber ("VACUUM CHAMBER"); the technician reacts. Close on the visor: "~15 SECONDS / STILL AWAKE". The tester sinks to his knees, and a card shows "HIS LAST MEMORY": a cartoon tongue fizzing with bubbles. Across to the console: the lever goes down and the dial swings back up ("AIR BACK IN!"). The tester stands and gives a thumbs up: "HE WAS FINE!" | WHITE at 48.40 |
| 48.4–52.1 | **M. The doorway** | You're safe in the lander doorway, waving, with a suited rescuer giving a thumbs up behind you. "Check your suit": you pat your shirt and shrug ("CHECK YOUR SUIT!"), and the comment prompt appears. On "Because..." you walk out to the steps again, still with no suit, and the camera settles into frame 1, so the video loops. | loop |

## "Capture everything important"

Every key object is listed per beat in `build/lib/world.js` (`fc(...)`):
- **The Moon:** you, your coffee, the hot ground, the thermometer, the rescuer.
- **Inside you:** your blood, your lungs, the small vessel.
- **The night side:** the thermometer.
- **The lab:** the tester, the leak, the dial.

The frame-by-frame check (`render.js check`) ran on every 2nd frame (781 frames). It confirms each object is:
- inside the frame;
- not under the caption or title;
- not blocked by anything;
- not touched by the camera's near clip.

**Result: 0 problem frames.** The first pass had 104.

**Fixed in this pass:**
- **The chamber:** its steel rings crossed the open front and hid the tester. They now follow the wall only.
- **The tester:** the gold visor now faces forward.
- **The coffee close-up:** the camera pulled back so your face and the mug both fit above the captions. The bubbles and ice crystals are smaller.
- **The hot ground:** the camera is reframed, the thermometer moved next to you, and the glow is stronger.
- **The lungs:** the first frame is wider. The O₂ bubbles are smaller and sit above the captions.
- **The console:** the camera now holds on the dial while the needle swings back up.
- **The doorway:** the camera now shows the rescuer.
- **Small fixes:** your finger-wag no longer covers your face, and "LIGHTS OUT" fits its card.

**Notes:**
- Every fast turn is at a join (12.7, 15.3, 17.75 and 34.35 s), hidden in the flash or dip. Nothing else turns faster than 160°/s.
- **Your rescue is simplified:** at the end you're already safe in the doorway with a suited rescuer. That's quicker than showing the pull-in, and it keeps the loop clean. It's a cartoon "what if", as labelled in `script.md`.
- **Facts on screen:** +120 °C / −130 °C (NASA equator figures), "~15 SECONDS / STILL AWAKE", "1960s" and the bubbling spit all match `script.md`. The dial and the chalkboard are decoration and show no real readings.
