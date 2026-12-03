# Ricks Clips (@ricksclips3000): style breakdown

This covers 14 of the channel's latest 20 shorts (published Oct 26 to Nov 20, 2026). Each one was analysed shot by shot with the vidIQ connector, which watches the video and describes it with AI. The numbered files hold the per-short detail. This page lists the patterns that repeat across all of them.

> **Method caveat:** this is **not** true 30fps frame-by-frame data. YouTube blocks downloads from the cloud session ("confirm you're not a bot"), so the video files were never available here. Timestamps and shot lengths are the AI's estimates, roughly ±0.2s. Hex colours and words-per-second figures are estimates too. For exact frame data, download the files locally, put them in `reference/`, and run ffmpeg scene detection on them.

## Coverage

| # | Short | Views | Len | Shots | ASL | File |
|---|---|---|---|---|---|---|
| 01 | Why Astronauts Can't Flush in Space | 985K | 62s | — | — | *not analysed* |
| 02 | The Prisoner Who Tunneled Into a Bank | 1.21M | 56s | 19 | 2.93s | [02](02-prisoner-tunneled-into-bank.md) |
| 03 | Why Samurai Feared The Flying Thunder | 1.75M | 60s | 23 | 2.60s | [03](03-samurai-flying-thunder.md) |
| 04 | The Instinct That Makes You Crash | 13.1M | 60s | 27 | 2.22s | [04](04-instinct-that-makes-you-crash.md) |
| 05 | How Mine Salting Worked | 7.57M | 62s | 28 | 2.18s | [05](05-how-mine-salting-worked.md) |
| 06 | How One Cart Stopped an Entire Army | 10.5M | 67s | 37 | 1.78s | [06](06-one-cart-stopped-an-army.md) |
| 07 | Why Drivers Started Filming The Road | 5.52M | 63s | 19 | 3.28s | [07](07-drivers-started-filming-the-road.md) |
| 08 | This Shape Saved Roller Coasters | 14.4M | 64s | 21 | 3.02s | [08](08-shape-saved-roller-coasters.md) |
| 09 | The Pink Prison Cell Experiment | 11.9M | 66s | — | — | [09](09-pink-prison-cell-experiment.md) *(partial: first 16s only)* |
| 10 | Why Perfect Railroads Don't Work | 32.6M | 66s | 32 | 2.03s | [10](10-perfect-railroads-dont-work.md) |
| 11 | Why Sailors Carried Storm Oil | 17.3M | 65s | 22 | 2.90s | [11](11-sailors-carried-storm-oil.md) |
| 12 | How a Mirror Rigged a Horse Race | 5.82M | 65s | 25 | 2.56s | [12](12-mirror-rigged-a-horse-race.md) |
| 13 | The Town Built Around a Button | 3.90M | 66s | 24 | 2.71s | [13](13-town-built-around-a-button.md) |
| 14 | Why the Second Draw Always Wins | 10.2M | 57s | 14 | 4.05s | [14](14-second-draw-always-wins.md) |
| 15 | Every Memory Has a Price | 634K | 78s | 27 | 2.86s | [15](15-every-memory-has-a-price.md) |
| 16–20 | Winning Tickets · Grave Bell · Cashiers Lottery · Job Nobody Wants in Japan · Burglar Who Only Moved Furniture | | | | | *not analysed (out of vidIQ credits)* |

**Across the 13 complete analyses:** about 24.5 shots per video, and an average shot length (ASL) of about **2.7s**. The fastest is #06 at 1.78s and the slowest is #14 at 4.05s. Almost every video runs 56–67s.

---

## 1. The format formula

Every video follows the same recipe:

1. **Hook (0–2s):** a strange action, shown and narrated at the same moment. Examples: firing gold from a shotgun into a mine wall, pouring cooking oil into the sea, deliberately misaligning a railway, rolling a bomb that won't go off, drilling 82 holes. The narrator's first line is a "He did X…" paradox, sometimes with a number in it.
2. **Setup (2–15s):** a cutaway shows the stakes: a huge army, the enemy, a race, or the con.
3. **Mockery or doubt (10–30s):** a boss, rival or commander laughs at the hero or forbids the plan. Comedy beats: slaps, rage faces, steam from the ears.
4. **Escalation (20–45s):** the plan is carried out, or the problem gets worse. This section usually includes a night-time or rain sequence.
5. **The science or "why" (40–55s):** the real explanation. It cuts to a **macro, cross-section or exploded-view diagram**, a **POV demo**, or a **visual metaphor** (the brain as a telegraph office, a soup bowl as the ocean, a car-on-a-hairpin analogy).
6. **Payoff (55–65s):** the rival or enemy is destroyed, often with a big explosion or mushroom cloud, while the hero stands calm and deadpan. Some endings **loop** straight back to the opening (#04, #13).

Titles use one of three templates: **"Why X …"**, **"How X …"**, or **"The [noun] Who/That …"**. Topics are historical tricks, engineering details, and psychology or physics. The biggest hits (32.6M, 17.3M, 14.4M, 13.1M) are all "a clever trick + the science behind it". The emotional drama (#15) is the channel's worst performer.

## 2. Art style (identical in every video)

- **Hybrid 2.5D:** flat **2D stick-figure "Flash" puppet characters** are composited into **3D environments**. The environments vary from realistic PBR (Unreal/Blender-like, with dust, god rays and soil cross-sections) to stylised cel-shaded low-poly (Unity / Planet Coaster / BeamNG-like).
- Characters face the camera like billboards, use cut-out rigs, and get light squash-and-stretch.
- 2D particle effects are layered on top: dust, smoke, sparks, cash, sweat drops, flame auras.

## 3. Characters

- **Base model:** white round or pill-shaped head, **dot eyes**, line brows, a simple line mouth, thin black stick limbs, and a pill or capsule torso. Outlines are thick black, 2–3px.
- **Identity comes from costume and props, not faces.** The hat does most of the work: hard hat with lamp, kabuto, stetson, bowler, top hat with monocle, bicorne, chef's toque, railway cap, police cap. Add one signature colour (orange jumpsuit, red plaid, teal jacket, yellow shirt).
- **The same cast appears every time:**
  - *Hero:* calm and deadpan, with half-lidded eyes, often a worker such as a miner, cook, engineer or prisoner.
  - *Boss or authority:* moustache, panics or rages, and turns purple with steam coming from his ears.
  - *Rich rival or tycoon:* top hat, monocle, white or black suit, smug toothy grin. He usually gets destroyed.
  - *Crowd or soldiers:* instanced variants of the base model.
- **The reactions are big and meme-like:** sweat drops, vibrating pupils, bulging shock eyes, mouths flapping open when screaming, red anger eyes, flame or "super saiyan" auras, cross-eyes when knocked out, and neon reflections spinning in the eyes.

## 4. World and settings

- Each video gets **one specific era**: Old West or Gold Rush, feudal Japan, Joseon Korea, the Age of Sail, the 1880s railroad boom, a 1920s racetrack, a modern prison or highway, or a dystopian sci-fi city.
- Each has **one hero prop** at the centre of the explanation: the hwacha cart, the fuse spiral, the teardrop loop, the dashcam, the mirror, the red button.
- Common views: **cross-sections** (tunnels, soil, vaults), **wide aerial establishing shots** showing scale ("10,000 samurai"), and **macro inserts** of the mechanism.
- Night, rain and storm scenes are used as the mid-video "tension" act.

## 5. Camera language

- **The push-in is the default move.** Almost every shot has a slow push-in. Emphasis comes from a **fast push-in or snap zoom**, sometimes with bounce easing.
- **Big moves are kept for scale and action:** a fast crane or pull-out reveals an army, a town or a wall; side-scrolling lateral tracks follow running or rolling objects; chase or dolly cams follow vehicles, bullets, carts and dynamite; orbits are used around a hero prop or a 3D diagram.
- **POV shots:** dashboard views, roller-coaster drops, looking down a gun barrel, through a magnifying glass, or through binoculars with a vignette.
- **Camera shake on every impact:** crashes, explosions, slaps, screams, gunshots.
- **Dutch angles and low angles** for tension and authority. **Top-down** for prop inserts such as chips, gold flakes, a soup bowl or a passbook.

## 6. Transitions

- **About 85% are hard cuts**, made on narration beats or action.
- **Match cuts** link scenes in space: tunnel → vault, poor side → rich side, bullet → holster.
- **Smash cuts and white-flash cuts** for time jumps ("next morning") and punchlines.
- **Zoom-through cuts** take the viewer into an eye, pupil, puddle or polaroid when moving into a metaphor or memory, then a **match zoom-out** brings them back.
- **Whip pans and whip tilts** follow motion: an oil stream, a track expanding, a thrown rock.
- **Iris or telescope wipes** for binocular POVs.
- **Cross-dissolves are rare.** They appear mostly in the mystery or drama videos (#13, #15).

## 7. Lighting

- **Daytime:** hard high-noon key light, crisp shadows, saturated blue sky, roughly 5600K.
- **Interiors:** warm tungsten practicals (lanterns, bulbs, campfires) around 2700–3200K, with **volumetric god rays and dust** in the light shafts.
- **Night:** deep navy or cyan ambient light against warm orange practicals, a **teal-and-orange** look. Rain gets specular reflections on wet surfaces.
- Bloom on emissive sources: neon, explosions, glowing rings.

## 8. Colour grade

- Saturated primary colours with high contrast. Each video gets an **era palette**: ochre and gold for the Old West, teal and orange for samurai nights, red and navy for nautical, terracotta and turquoise for desert railroads.
- The hero's costume colour is chosen to stand out against the environment, for example orange against grey prison blues.
- Night and drama scenes lift the blues and add a vignette.

## 9. Captions

- **Font:** Montserrat Black, The Bold Font or Impact.
- **Style:** **white fill, thick black stroke** and a soft drop shadow.
- **Position:** centred in the **lower third**.
- **Animation:** **1–2 words at a time**, popping in word by word with a scale-up or bounce, timed to the syllables of the voiceover.
- Some videos highlight keywords in **yellow** (or cyan).

## 10. Audio

- **Narrator:** an upbeat, conversational American male storyteller at about **3.2–4.0 words per second**. The emotional piece (#15) drops to about 2.5–3.0 words per second with a deeper, calmer voice.
- **Music matches the era:** banjo and acoustic for the West, pizzicato for comedy, ragtime for the 1920s, orchestral and percussion for samurai, synth arpeggios for mystery. It builds toward the climax and **drops out for comic or dramatic hits**.
- **Foley is timed to every cut and action:** impacts, cash drops, metal clangs, fuse hiss, slide-whistle and cartoon stingers on punchlines, and a sub-bass explosion at the payoff.

## 11. Shot-length rhythm

- Action beats use 0.8–1.5s shots. Ordinary narrative uses 2–3s. **Explanation and diagram shots run 4–7.6s**, the longest in each video.
- The first 5 seconds usually contain 3–5 cuts.
- The final payoff shot is held a little longer (3–7s) for the reaction or the explosion.

## 12. Checklist for making your own

1. Pick a real trick, physics fact or historical loophole. Write a "He did [weird thing]…" hook.
2. Cast the hero (deadpan worker), the authority figure who doubts them, and the smug rival who gets destroyed.
3. Choose one era, one palette and one hero prop.
4. Build 3D sets and draw 2D stick puppets with hat-based character design.
5. Use about 25 shots in 60–65s, with an average of about 2.7s. Push-in on everything, add shake on impacts, and use hard cuts.
6. Put the "why" at 40–55s as a macro, cross-section or metaphor shot, held for 4–7s.
7. End on an explosion or destruction with the hero calm in the foreground, or loop back to the first shot.
8. Add word-by-word white/black captions in the lower third, a fast narrator, an era-specific music bed, and foley on every cut.
