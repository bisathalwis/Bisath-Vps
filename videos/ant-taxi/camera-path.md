# How Many Ants Would It Take to Carry You? Camera path (Stage 3)

**The camera:** one flowing camera for 40.93 s, with no hard cuts.
- **Five places:**
  - your street at golden hour (the pavement, the ant carpet, the scent trail, the anthill, a bathroom scale);
  - ant size: giant concrete and a wall of grass;
  - a cross-section of the nest;
  - the whole planet;
  - your street again, flooded with ants.
- **The joins between places hide in a whip smear (a directional blur) or a white flash:**
  - 3.70 s: street → ant size (whip);
  - 7.40 s: ant size → the bathroom scale (whip);
  - 12.75 s: street → ant size (whip);
  - 15.40 s: ant size → lift-off (whip);
  - 27.50 s and 28.00 s: your face → the nest cross-section (whips);
  - 29.70 s: nest → the march (whip);
  - 32.15 s: street → the planet (white);
  - 34.55 s: planet → you in the flooded road (white);
  - 37.05 s: the road → outside the anthill (whip);
  - 40.45 s: you lie back down → frame 1 (whip): the loop.
- **Smoothing:** Hermite-smoothed, never across a join, with motion blur (more samples on fast moves).
- **Snap zooms** on: ANTS, GENIUS, 50, MILLIGRAMS, 70, MILLION, EASY, 2,300,000, WEIGHTLIFTER, LIFT-OFF, TUG OF WAR, SPINNING, SMELLS, NEST, WAIT, FOOD, the "oh no", LUNCH, QUADRILLION, PER PERSON, EXIST and STILL GENIUS.
- **Shakes:** on "weightlifter" (14.95 s), lift-off (15.58 s) and "oh no" (30.97 s).
- **Timing:** follows your approved voice (`build/events.json`, 40.93 s).

**The world clock (separate from your voice and the captions):**
- **0.3× slow-mo** on "Lift-off!" (15.45–16.3 s): you rise one whole centimetre, very dramatically.
- **"Lunch" close-up:** during the march the camera rides along with your sliding face (31.0–31.55 s), so it never drifts out of frame.

**The realistic look:**
- **Street:**
  - concrete pavement with normal maps;
  - 90,000 grass blades;
  - eleven bungalows and trees in warm low sun.
- **Ants:**
  - real 3D ants for the close-ups: tripod walking gait, glossy reddish-brown shell;
  - thousands of instanced ants around you;
  - a moving carpet of ant sheets for the crowd shots. In the flooded road those ants get a warm tint so they read against the dark tarmac.
- **Nest:** a cross-section with tunnels, chambers and a pantry of seeds.
- **The planet:** it glitters with ants.
- **Film finish:** AgX tone mapping, depth of field, bloom and grain.
- **The host:** `PRESETS.host`, unchanged. Your only prop is the briefcase (plus your phone for "maps").
- **No logos, flags or brand colours.** The phone's map is generic.

**Faces (one readable expression per line):**

| Time | Line | Expression |
|---|---|---|
| 0 | "carry me to work" | smug |
| 3.0 | "Genius." | smug |
| 7.4 | "Me: about 70 kilos." | proud chin |
| 11.7 | "Easy." | proud, arms crossed |
| 12.2 | "Okay, two million." | deadpan, pointing up |
| 15.45 | "Lift-off!" | excited, both fists up |
| 16.3 | "Problem one" | deadpan |
| 20.6 | the phone map | smug |
| 27.5 | "Wait." | worried |
| 29.7 | "I'm not the passenger." | nervous |
| 30.97 | **"I'm the lunch."** | **oh no**, hands on cheeks (the one big reaction) |
| 34.55 | "two and a half million" | deadpan, then smug |
| 36.3 | "for every human" | proud, presenting yourself |
| 38.31 | "already exist" | proud chin |
| 39.9 | "So tomorrow..." | sly |

The lip-sync follows your voice's loudness, frame by frame.

## Shot list

| Time (s) | Line | Camera and action |
|---|---|---|
| 0.0 | "I'm getting ants to carry me to work." | **Frame 1:** you lie on the pavement hugging your briefcase, on a seething carpet of ants. Slow push. The title is on frame 1. Corner tag: "CARTOON MATHS. REAL ANT FACTS." |
| 2.25 | "...to work." | You point down the street. |
| 3.02 | "Genius." | Snap over your smug face. |
| 3.7 | (whip) | Down to ant size: one ant on giant concrete under a wall of grass. |
| 4.72 | "Some ants lift 50 times their weight." | It hoists a leaf like a sail. Green tag: "UP TO 50× ITS WEIGHT (SOME ANT SPECIES)". |
| 6.24 | "One ant: three milligrams." | An ant on a jeweller's scale. The screen ticks from 0.000 g to 0.003 g at 6.73. Tag: "1 ANT ≈ 3 mg". |
| 7.4 | "Me: about 70 kilos." | Whip to you on a bathroom scale: "70.0 kg". Tag: "ME ≈ 70 kg". |
| 9.55 | "Simple maths: half a million ants." | Sum card: 70 kg ÷ 150 mg (1 ant lifts 3 mg × 50). The counter rolls to 466,667. |
| 11.72 | "Easy." | Arms crossed. Card: "HALF A MILLION · BEST CASE". |
| 12.75 | "Okay, two million." | Whip back to ant size: a tiny weightlifter ant under a barbell. Red tag: "AT 10×: ≈ 2,300,000 ANTS", sub-line "MOST ANTS LIFT 10–50× THEIR WEIGHT". |
| 14.81 | "Not every ant's a weightlifter." | It strains; a small shake. |
| 15.4 | "Lift-off!" | Whip to an elevated 3/4 view of you. Slow-mo: you rise 1 cm, fists up. Tag: "+1 cm". |
| 16.9 | "Problem one: most ants pull different ways." | Top-down: six gangs pull outwards, with an arrow on each. Tag: "TUG OF WAR". |
| 18.6 | "I'm not going to work. I'm spinning." | You spin round on the carpet. A counter: "SPINS: n". |
| 20.57 | "Problem two: they don't read maps." | You hold your phone up: a map with a "WORK" pin. |
| 22.54 | "They follow smells." | Smell vision: the street darkens and a glowing green scent trail lights up. Tag: "ANTS FOLLOW SCENT TRAILS". |
| 23.52 | "And this smell trail goes..." | The camera rides low along the trail; ants march both ways. |
| 26.14 | "...to their nest." | The trail ends at the anthill. Tag: "THEIR NEST". |
| 27.5 | "Wait." | Whip to your worried face. |
| 28.0 | "Ants carry food to the nest." | Whip into the nest's cross-section: tunnels, chambers, a pantry of seeds. Tag: "ANTS CARRY FOOD HOME". |
| 29.7 | "I'm not the passenger." | Whip: the swarm marches you feet first towards the anthill. The camera waits just past the mound. |
| 30.97 | "I'm the lunch." | Snap over your face as you slide: hands on cheeks, eyes wide. Red tag: "YOU = FOOD?" |
| 32.15 | "Good news: 20 quadrillion ants live on Earth." | White flash to the whole planet, glittering with ants as a wave passes over it. Tag: "≈ 20,000,000,000,000,000 ANTS (20 QUADRILLION · PNAS 2022)". |
| 34.55 | "That's two and a half million..." | White flash: low at your feet in the road; ants swarm across your shoes. |
| 35.4 | "...for every human." | Crane up: the whole street is carpeted with ants. Tag: "≈ 2.5 MILLION ANTS PER PERSON". You present yourself at 36.25. |
| 37.05 | "So my ants already exist." | Whip: you sit outside the anthill with your back to it, dusting your briefcase. Ants stream in behind you. |
| 38.31 | (the tag) | Closer, proud chin. Red tag: "(THEY'RE NOT YOURS)". |
| 39.04 | "Still genius. So tomorrow..." | Smug, then sly. Comment prompt: "WHAT SHOULD I TRY NEXT? 👇". |
| 39.95 | (loop) | You lie back down; the camera rises, then whips at 40.45 into frame 1. |

## Facts on screen (all sourced in `script.md`)
- **Some ants lift up to 50× their body weight.** Labelled "SOME ANT SPECIES".
- **Ant weight:** about 3 mg (typical worker ants weigh 1–5 mg).
- **The sums:**
  - 70 kg ÷ (3 mg × 50) = 466,667 ants;
  - at 10×, 70 kg ÷ 30 mg ≈ 2,333,333 ants.
- **Total ants:** about 20 quadrillion on Earth (Schultheiss et al., PNAS 2022). ÷ about 8.1 billion people ≈ 2.5 million per person.
- **Cartoon parts, labelled "CARTOON MATHS":** the lift-off, the spinning and the march.

## Checks
- **Focus check** (`node render.js check`): 0 problems on both 5-frame sample passes (frames 0, 5, 10… and 1, 6, 11…).
  - The check covers your face, the ants, the jeweller's scale display, the bathroom scale, the phone, the trail, the anthill, the pantry, the planet and your feet.
  - Each stays in frame and clear of the captions and title.
  - The fast turns it prints are the whip smears themselves.
- **Contact check** (every one of the 1,228 frames): **0 frames** where you sink into anything or float.
  - The check caught your forearms cutting through the briefcase's edges. Fixed:
    - the case now sits 4 cm lower on your chest;
    - your hands rest on top, with your elbows lifted;
    - every gesture (point, cheer, phone, hands on cheeks) leaves the case in an outward arc;
    - for those gestures the case slides down onto your belly.
  - The phone is in your hand from its first frame.
  - **Proof it works:** pushing the briefcase 16 cm into your chest makes the check fail (frames 0 and 900 flagged).
- **Pace check** (`kit/antigravity/tools/pace_check.py`): 72 changes in 40.93 s (1.76 a second). Longest gap: 0.90 s.
