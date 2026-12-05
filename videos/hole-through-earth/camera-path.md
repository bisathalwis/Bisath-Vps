# What If You Fell Through the Earth? Camera path (Stage 3)

**The camera:** one continuous camera for 39.6 s, with no hard cuts.
- Four world changes are hidden inside a dark dip or a white flash while the camera keeps moving.
- The move is Hermite-smoothed, with motion blur, a light handheld float and a small dutch tilt on every shot.
- There's a quick zoom punch on each story hit (the jump, 38 MIN, OTHER SIDE, 8 KM/S, the centre, GRAVITY, ~6,000 °C, the Sun, HOW DEEP?, 1970, 19 years, 12 KM, 180 °C, the drill stopping, 0.2 %).
- Times follow your approved ElevenLabs voice (`build/events.json`).

**The 3D world (all our own designs, no logos, flags or brand colours):**
- **"You":** the same made-up homeowner in the blue tee as in episode 1, with the same mint-and-coral house.
- **The tiny planet:**
  - your backyard sits on the north pole;
  - a quarter is cut away to show the layers in their real proportions (the crust is drawn thicker so you can see it): crust, mantle, the orange outer core and the hot inner core;
  - a glowing tunnel runs pole to pole, and a little palm island sits on the south pole;
  - trees, little houses and clouds cover the planet, with space and stars around it.
- **The Arctic drill site:**
  - a floating cut-out block of snowy ground, with the rock layers on its cut face and km marks every 2 km (drawn to scale: 6 m = 1 km);
  - in 1970 it's night under the aurora: a red-and-white lattice rig, a drill hall and a made-up crew in winter jumpers and hats;
  - today it's ruins in the snow and the sealed, rusty cap.

| Time | World | Camera move | Join out |
|---|---|---|---|
| 0.0–5.8 | **P. Your backyard on the tiny planet** | Frame 1 is already moving, under the title: you stand at the glowing hole with the house behind you. You jump in and "38 MIN" pops in. The camera whips out to the whole planet with its cut-away; dots trace the path and "OTHER SIDE" pins the far pole. Then it pushes straight into the cut-away, onto you falling. | (none) |
| 5.8–14.7 | **P. The tunnel** | The camera flies beside you down the tunnel, with live "MIN FALLING" and "KM/S" tags. Speed peaks at 8.0 KM/S at the centre (9.3 s), where you flip and the camera rolls 180° with you. A GRAVITY arrow points back to the centre as you slow. The camera swings out and under the planet: you pop out on the island at 38 MIN, 0.0 KM/S. | (none) |
| 14.7–22.6 | **P. The core, the tiny rig** | Up and back into the cut-away; the camera rolls level. The core glows: "~6,000 °C". A little Sun pops up above it: "= SUN'S SURFACE". The camera rises up the cut face to a tiny drill rig on the crust: "HOW DEEP?" | DARK at 22.60 |
| 22.6–31.6 | **K. The Arctic drill site, 1970–1989** | Night and the aurora; "1970". Close on the crew cheering as the drill starts. "19 years later": the year rolls to 1989 as the camera drops down the cut face after the drill bit; the depth counter climbs to 12.2 KM. At the bottom the rock glows: "180 °C". The drill stops turning. | WHITE at 31.60 |
| 31.6–34.4 | **P. The tiny planet** | Pull back from the tiny rig: its 12 km is a red dot, and a white line runs 6,371 km to the centre. Out to the whole planet: "0.2 %". | DARK at 34.38 |
| 34.4–36.9 | **K. The site today** | Low and close around the sealed, rusty cap among the ruins: "SEALED". | WHITE at 36.85 |
| 36.9–39.6 | **P. Your backyard** | You dig the hole yourself. The comment prompt "WHAT SHOULD WE TRY NEXT? 👇" is drawn in the render under the captions and gone before the loop point. You plant the shovel and grin, the hole lights up, and the camera settles into frame 1. The last frame IS frame 1, so the video loops on "Jump in here". | loop |

## "Capture everything important"

Every key object is checked per beat in `build/lib/world.js` (`fc(...)`), 287 checks across the timeline (every 3rd frame). Each check confirms the object is on screen, not hidden behind anything, and clear of the title and captions:
- you, the hole, you falling, you on the island;
- the whole planet, the core, the little Sun, the tiny rig, the ruler line;
- the Arctic rig, the crew, the drill bit, the cap.

**Results:**
- The camera never clips through anything.
- The fastest turn is 175°/s, during the roll at the centre.
- Two frames (39.0–39.1 s) have the glowing hole just touching the top of the caption area as the camera settles. It's a wide ring and stays visible around the words.

## Facts on screen (all checked at the script stage)

- **38 minutes** for the fall through.
- **About 8 km/s** at the centre.
- **About 6,000 °C** at the core, similar to the Sun's surface.
- **Kola:** drilling started in 1970 and reached 12,262 m (12.2 km) in 1989; the rock was 180 °C; the hole is now sealed with a welded metal cap.
- **12 km ÷ 6,371 km ≈ 0.19 %**, so "0.2 %".
- The live "MIN FALLING" clock follows the simple-harmonic fall the script describes. The crew, the rig's design and the planet's continents are made up.
