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

**Across the 13 complete analyses:** about 24.5 "shots" per video, and an average length of about **2.7s**. These are really **beats within one continuous camera move**, not separate shots (see section 5). The fastest is #06 at 1.78s and the slowest is #14 at 4.05s. Almost every video runs 56–67s.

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

## 5. Camera language: one continuous, flowing camera

> **Correction from watching the videos:** vidIQ's AI described these shorts as sequences of hard-cut "shots". They aren't. **There are no hard cuts and no fixed shot types.** The whole video plays as **one smooth, unbroken camera flow**, and every scene change happens *through* a camera move. Read the "shots" and timestamps in the per-video files as **beats or waypoints along one continuous camera path**, not as separate shots.

- **The camera never stops.** It is always moving, easing from one move into the next with no static holds. Framing changes continuously, sliding from wide to close-up to aerial within a single move instead of being set per shot.
- **Dynamic, energetic moves:** fast fly-throughs, swooping cranes, sweeping orbits around characters and props, aggressive push-ins that slow at the end, fast pull-backs that reveal scale, and lateral tracks that race alongside moving objects.
- **The camera follows the action and hands off between subjects:** it rides with a bullet, a mine cart, an oil stream, dynamite or a car, and whatever it follows leads it into the next scene.
- **Scale changes in one move:** pushing from a character's face out to an aerial view of an army or town, or diving from a wide shot down into a macro of the mechanism.
- **POV moments are flown into, not cut to:** the camera pushes into the dashboard, the coaster seat, the gun barrel, the magnifying glass or the binoculars.
- **Camera shake on impacts** (crashes, explosions, slaps, gunshots) is added on top of the move without breaking the flow.
- **Angles shift as the camera travels:** low and Dutch angles for tension and authority, top-down as it passes over props.

## 6. Transitions: the camera move is the transition

Each scene flows into the next through one of these camera techniques; none of them is a cut:

- **Push-through or fly-through:** the camera flies into or through an object (a wall, a hole, a doorway, a window, an eye, a puddle, a polaroid, the glass of a gauge) and comes out in the next scene. It is used for metaphors, memories and changes of location.
- **Whip pan or whip tilt:** a fast swing with motion blur that lands on the next scene. It is often motivated by motion such as an oil stream, a thrown rock or the track stretching out.
- **Follow-the-object hand-off:** the camera tracks a moving object (bullet, cart, dynamite, car, rolling bomb) and that object carries it into the next place.
- **Crane or rise and descend:** the camera rises into the sky or an aerial view, then drops down into a new location or time of day (day to night, "next morning").
- **Orbit reveal:** the camera circles a character or prop, and the background behind it becomes the next scene as it comes around.
- **Pull-out or zoom-out reveal:** the camera pulls back from a close-up to reveal a new context, such as a cross-section, the other side of a wall, or the full scale.
- **Dive-in and dive-out:** a continuous zoom into a macro or diagram for the explanation, then back out to the story.
- **Match moves:** the camera keeps one continuous motion while the scene changes underneath it (tunnel → vault, poor side → rich side).

## 6b. Making this flow (production notes)

- In 3D, build it as **one long camera path**, or as several paths joined with **matched velocity and direction** at each hand-off, so the motion never jerks or stops.
- Hide each scene change inside a move: motion blur on whips, a dark or solid object filling the frame on a push-through, or sky or ground filling the frame on a crane move.
- Use **ease-in and ease-out curves** on every move. Speed is the tool: fast moves give energy and transitions, slower drifts give the explanation beats, but the camera never fully stops.
- Time the moves to the narration: the camera arrives at each beat as the narrator says the key word.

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
- **Foley is timed to every camera move and action:** whooshes on whip pans and fly-throughs, impacts, cash drops, metal clangs, fuse hiss, slide-whistle and cartoon stingers on punchlines, and a sub-bass explosion at the payoff.

## 11. Movement rhythm

Since there are no cuts, the pace comes from **how fast the camera moves and how often it changes direction**, not from shot length. The beat timings vidIQ reported as "shots" show the rhythm:

- **Fast, high-energy moves (about 1–1.5s per beat):** the hook and action moments. The first 5 seconds pass through 3–5 locations or subjects.
- **Medium flow (about 2–3s per beat):** ordinary narration.
- **Slow drifts and orbits (about 4–7s):** the explanation or diagram section, and the final payoff, so viewers have time to take it in.
- On average the camera reaches a new subject or framing about every **2.7s**, which is about 25 beats in a 60–65s video.

## 12. Checklist for making your own

1. Pick a real trick, physics fact or historical loophole. Write a "He did [weird thing]…" hook.
2. Cast the hero (deadpan worker), the authority figure who doubts them, and the smug rival who gets destroyed.
3. Choose one era, one palette and one hero prop.
4. Build 3D sets and draw 2D stick puppets with hat-based character design.
5. Plan **one continuous camera path** of 60–65s with about 25 beats (a new subject roughly every 2.7s). **Don't use hard cuts.** Every scene change is a camera move: a fly-through, whip pan, crane, orbit reveal, or following a moving object. Keep the camera moving dynamically, and add shake on impacts.
6. Put the "why" at 40–55s as a dive into a macro, cross-section or metaphor, with slower drifting for 4–7s, then fly back out.
7. End on an explosion or destruction with the hero calm in the foreground, or loop back to the first shot.
8. Add word-by-word white/black captions in the lower third, a fast narrator, an era-specific music bed, and foley on every cut.
