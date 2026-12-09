# What If You Charged Your Phone With Lightning? Camera path (Stage 3)

**The camera:** one flowing camera for 49.99 s, with no hard cuts.
- **Five places:**
  - the storm hill;
  - a dark charger lab;
  - the Sun;
  - the whole planet;
  - your living room.
- **The joins between places hide in a whip smear (a directional blur) or a white flash:**
  - 18.08 s: hill → lab (whip);
  - 23.12 s: lab → hill replay (whip);
  - 29.05 s: hill → Sun (whip up);
  - 31.30 s: Sun → hill (whip);
  - 40.65 s: up from the hill → planet (white);
  - 43.90 s: planet → living room (white);
  - 48.60 s: living room → hill (whip): the loop.
- **Smoothing:** the move is Hermite-smoothed, never across a join, with motion blur (more samples on fast moves).
- **Snap zooms** hit the key words:
  - plug click, GENIUS, BILLION, MY PHONE, CHARGES, FIFTY YEARS, the heel tap and the strike;
  - 20 WATTS, TRILLION, LIGHT, THUNDER, 50,000, SUN'S SURFACE, ZERO PERCENT, CRISPY, APPOINTMENTS;
  - ZERO PROTECTION, 40, INDOORS, PLUG, REVOLUTIONARY.
- **Shakes:** on the strike (15.36 s), the torrent (21.5 s), the thunder (26.03 s) and two time-lapse strikes.
- **Timing:** times follow your approved voice (`build/events.json`, 49.99 s).

**The world clock (separate from your voice and the captions):**
- **0.25× slow-mo** on "Here it comes!": the stepped leader races down, then crawls the last metres to the rod.
- **Frozen time** from contact (15.36 s) to 17.25 s:
  - rain hangs in the air;
  - a bullet-time orbit around the frozen bolt;
  - then a snap back to full speed, and the bolt is already gone.
- **A frozen replay** for "heat, light and thunder" and heat vision (23.1–29.0 s), marked "REPLAY".
- **A 7× time-lapse** while you wait (34.4–37.3 s): the clouds race.

**The realistic look (from your request; `build/lib/real.js`):**
- **Sky and ground:**
  - a storm-sky shader lit from inside by each flash;
  - a terrain with normal maps;
  - 70,000 grass blades bending in the wind;
  - rain streaks and a town glowing in the haze.
- **Materials:** physical steel, copper, rubber and glass, with image-based light from the sky.
- **Film finish:** AgX, ambient occlusion, depth of field, bloom, grain, and heat-vision and glare passes.
- **The host:** the same look as `PRESETS.host`, plus the yellow rubber boots from the look test. **Nothing in your hands** except where a line needs it (the plug at frame 1).
- **No logos, flags or brand colours.** The phones are generic.

**Faces (one readable expression per line):**

| Time | Line | Expression |
|---|---|---|
| 0 | "Genius." | smug, eureka finger |
| 3.6 | the billion joules | proud |
| 6.4 | "My phone holds..." | deadpan |
| 8.8 | the maths | smug |
| 11.45 | "Fifty years!" | excited, both arms up, hop |
| 13.0 | the boots | proud chin |
| 14.7 | "Here it comes!" | excited, pointing up |
| 17.3 | "microseconds" | deadpan |
| 33.34 | **"Phone: crispy."** | **oh no** (the one big reaction) |
| 34.4 | "appointments" | deadpan, arms crossed |
| 37.3 | the boots | worried |
| 38.7 | "Zero protection." | nervous fidget |
| 39.83 | "Oops." | sheepish shrug |
| 43.9 | "indoors" | smug |
| 46.91 | "Revolutionary." | proud chin, presenting the plug |
| 47.63 | "Still genius." | sly glance at the storm |

The lip-sync follows your voice's loudness, frame by frame. In frozen time you freeze too.

## Shot list

| Time (s) | Line | Camera and action |
|---|---|---|
| 0.0 | "I'm charging my phone with lightning." | **Frame 1:** a slow push on you at the phone stand. Your hand is on the plug, and a bolt is already flashing behind you. Click at 0.45: the screen shows charging. Corner tag: "CARTOON. NEVER TRY THIS." |
| 1.8 | "...lightning." | The cloud flashes. |
| 2.9 | "Genius." | Snap zoom to your face: smug, with a eureka finger. |
| 3.66 | "One bolt carries about a billion joules." | Whip up to the cloud. A far bolt flickers and restrikes (3.95, 4.5, 5.06, 5.7). Green tag with a tick: "1 BOLT ≈ 1,000,000,000 J". |
| 6.46 | "My phone holds about fifty thousand." | Whip down into the phone: an x-ray shows the battery cell. Tag: "PHONE BATTERY ≈ 50,000 J". |
| 8.83 | "That's 18,000 charges. Fifty years of battery!" | Pull back to you at a safe spot, well away from the rod. A sum card: 1,000,000,000 J ÷ 54,000 J, the counter rolls to "≈ 18,500 CHARGES", then "≈ 50 YEARS!" while you hop. |
| 13.04 | "Safety first: rubber boots." | Whip down to the boots. A heel tap at 14.15. Tag: "MY SAFETY GEAR". |
| 14.7 | "Here it comes!" | Slow-mo, wide and low: you point up as the leader steps down to the rod. |
| 15.36 | "Problem one: it's over in microseconds." | A 2-frame white flash on contact, a shake and frozen time. Bullet-time orbit; the stopwatch reads "0.00003 s". Tag: "MAIN SURGE: TENS OF MICROSECONDS". |
| 17.25 | | Full speed again: the bolt is gone. You, deadpan; the phone is already toast. |
| 18.08 | "My charger sips twenty watts." | Whip into the charger lab. A thin cable carries a trickle of glowing dots. Tag: "NORMAL CHARGER ≈ 20 W". The battery reads 42 % at 19.73. |
| 20.25 | "Lightning shoves in up to a trillion." | Whip right to a fat hose: a torrent blasts the same phone. It shakes (21.49) and sparks (22.0). Tag: "LIGHTNING: UP TO ~1,000,000,000,000 W / FOR AN INSTANT". |
| 23.12 | "Problem two: most turns into heat, light and thunder." | Whip to the frozen replay up the channel. Tag: "MOST ENERGY NEVER REACHES THE GROUND". On each word: heat shimmer (25.05), glare (25.56), then shock rings and a shake (26.03). |
| 26.48 | "The air hits 50,000 degrees Fahrenheit." | Heat vision as the camera pushes into the channel. Tag: "AIR ≈ 50,000 °F (≈ 28,000 °C)". |
| 29.05 | "Five times hotter than the Sun's surface." | Whip up to the Sun, with a bolt in front of it. Thermometer bars: the Sun's surface ≈ 10,000 °F; the lightning bar shoots 5× higher (≈ 50,000 °F). Tag: "5× HOTTER THAN THE SUN'S SURFACE". |
| 31.3 | "Battery: zero percent." | Whip to the toasted, smoking phone, then a snap on "zero" to the cracked "0%" screen. Tag: "BATTERY: 0%". |
| 33.34 | "Phone: crispy." | Your big reaction, while embers pop off the phone. |
| 34.41 | "Problem three: lightning doesn't take appointments." | Wide time-lapse: you wait with arms crossed and a clock spins. Bolts land over there (34.9), far away (35.5, 36.1) and on a lone tree (36.7), never on your rod. Tag: "WHERE & WHEN: UNPREDICTABLE". |
| 37.29 | "And rubber boots? Zero protection. Oops." | Snap to the boots: "RUBBER SOLE ≈ 1 cm / THE BOLT JUST CROSSED MILES OF AIR". Then the red tag "RUBBER SOLES: ZERO PROTECTION (US National Weather Service)". Tilt up to your nervous face, then a sheepish shrug. |
| 40.22 | "Good news..." | The camera rises up and away into a white flash. |
| 40.65 | "...lightning flashes forty times every second." | The whole planet flickers with storms. A counter ticks up at 40 a second. Tags: "≈ 40 FLASHES EVERY SECOND", then "≈ 1.3 BILLION A YEAR". |
| 43.9 | "So I'm charging indoors." | White flash into your living room: you're on the sofa, dry (still in the boots). Tag: "WHEN THUNDER ROARS, GO INDOORS (US National Weather Service)". |
| 45.94 | "With a plug." | Snap to the wall socket: a normal charger and a white cable to your phone on the side table. |
| 46.91 | "Revolutionary." | Back to you: proud chin, presenting it. |
| 47.63 | "Still genius." | A sly glance over your shoulder at the storm; lightning in the window at 48.2. Comment prompt: "WHAT SHOULD I TRY NEXT? 👇". |
| 48.6 | "So tomorrow..." | Whip back to the hill, then a push-in that lands exactly on frame 1. The title fades back, and the video loops. |

## Comedy pass (visual gags; the voice is untouched)

| Time | Gag |
|---|---|
| 3.2 | The eureka finger on "Genius." |
| 11.45 | A victory hop for "fifty years", under a sum card that is about to be wrong. |
| 14.15 | A proud heel tap of the yellow boots: "MY SAFETY GEAR". |
| 15.4–17.2 | Frozen time with a stopwatch, and the whole event is already over. |
| 18–23 | Trickle vs fire hose: the same tiny phone, two very different cables. |
| 31.3 | The phone, smoking, still on its tripod like a trophy. |
| 34.4 | Time-lapse: arms crossed, the clock spinning, bolts hitting everything except your rod. |
| 43.9 | The "revolutionary" invention is a normal wall plug, and you're still wearing the rubber boots indoors. |
| 48.1 | The sly glance at the storm on "Still genius. So tomorrow...". |

## Checks
- **Focus check** (`node render.js check`, all 1,500 frames): 0 problems after fixes.
  - The faces, the phone, the boots, the rod, the bolt channel, the Sun, the planet and the plug all stay in frame, clear of the captions and the title.
  - The fast turns it prints are the whip smears themselves.
- **Pace check** (`kit/antigravity/tools/pace_check.py`): 74 changes in 49.99 s (1.48 a second). Longest gap: 1.21 s.
- **Contact check** (new after your 45.3 s note; it runs inside `node render.js check` on all 1,500 frames): 0 frames where you sink into anything or float.
  - The sofa is now built to your seated body: cushion top 0.36 m, with you sitting on it, not in it.
  - The test also caught and fixed three hidden problems:
    - the boots 2 cm inside the hill;
    - the cable running through your feet;
    - your hand passing through the phone.
  - Proof that it works: sinking the seat 10 cm, or lifting you 20 cm, makes the check fail.
- **To fix in the full render (Stage 4):** the "Phone: crispy" shot should push harder on the reaction, so your raised hands show and the O-mouth reads clearly.
