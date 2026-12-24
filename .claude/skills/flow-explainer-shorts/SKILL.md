---
name: flow-explainer-shorts
description: Plan and produce the channel's "What if?" series (the locked lane) and other 40–65s vertical (9:16) animated explainer shorts in the "clever trick + the science behind it" style — 2D stick-figure characters in 3D worlds, one continuous dynamic camera flow with NO hard cuts (every transition is a camera move), fast narrator, word-by-word captions. Use whenever the user asks to make, script, storyboard, prompt or assemble a short/reel/TikTok "like the reference videos", a "Ricks Clips style" video, a flowing-camera explainer, or any video in this format.
---

# Flow Explainer Shorts

Make 60–65s vertical animated shorts that explain a clever trick, historical loophole or bit of physics/psychology as a tiny comedic story. The full style reference (14 analysed examples) is in `reference/analysis/` — read `reference/analysis/README.md` first if you need detail.

Make **original** stories, characters and worlds. Don't recreate a specific existing video, its characters, title or script.

## Non-negotiable style rules

1. **No hard cuts. Ever.** The whole video is **one continuous camera flow**. Every scene change happens *through* a camera move. There are no fixed "shots" — framing slides continuously from wide to close to aerial.
2. **The camera never stops.** Always moving, always eased. Fast for energy/transitions, slow drifts for explanations — never a dead static hold.
3. **Dynamic moves:** swooping cranes, fast fly-throughs, orbits, aggressive push-ins that ease out, fast reveal pull-backs, lateral tracks racing beside moving objects, POV dives. Add camera shake on impacts without breaking the flow.
4. **Look:** (current house style: 3D look-alike characters in vibrant high-detail 3D worlds; see "Look (standing user rule since the Netflix video)" below. The older reference style was:) flat 2D stick-figure puppet characters (white round heads, dot eyes, line brows/mouth, thin black limbs, thick 2–3px black outlines, flat fills) composited in **3D environments** (stylised cel-shaded low-poly or semi-realistic PBR with god rays, dust, fog).
5. **Captions:** 1–2 words at a time, word-by-word pop/scale-bounce synced to the voice, lower third, centred, heavy bold sans (Montserrat Black / Impact), white fill, thick black stroke, soft shadow; key words occasionally yellow.
6. **Voice:** upbeat, conversational, *natural-pitched* male storyteller (never a deep, booming voice), ~3.0–3.8 words/sec from a tight script rather than a sped-up voice (**~170–210 words for 60s**). Real dramatic pauses on "...", clear emotion on every character line, and every word intelligible. See "Voice: natural, error-free, emotional" below.

## Look and feel: 2D characters, real world, butter-smooth camera (house style, required)

Earlier builds used 3D toy rigs for the people and animals (the cat and pigeon episodes). Don't do that again. **Characters stay 2D. Everything else feels real.**

**Characters: flat 2D cut-outs that are alive.**
- **Hands with fingers (house style since the Wojtek video):** never plain circles for hands.
  - People: `drawHand` draws a palm, a thumb and four fingers. The thumb points forward on a hanging hand and up on a pointing hand. Fingers curl into a fist around a held prop, and `drawKnuckles` redraws them over it.
  - Animals: `drawPaw` draws a fat palm, four toes, small claws and an optional pad.
  - The character canvas is 640 px wide so reaching hands aren't clipped.
- **VOICE-OVERS NOW COME FROM THE USER (standing rule, overrides the narrator recipe below):** "Dont synthesis the voiceover again i will provide it." Never generate narration (no Chatterbox, Kokoro or any other TTS) unless the user asks for it again.
  - At Stage 2, give the user a copy-paste voice script: numbers written as words, "!" for punch, "?!" on the hook and "..." for beats, plus an optional version with Eleven v3 emotion tags. **Write the tags in angle brackets, such as `<excited>` or `<deadpan>`, never square brackets** (the creator's rule). Then wait for their audio.
  - With their file, only:
    - split it into lines;
    - trim silences (gaps between lines 0.17 s, inner silences at most 0.35 s);
    - apply one gain per line and a safety limiter.
    - Never stretch, pitch-shift or re-voice it. Use `adopt_steady.py <build> <dir of split lines> <tag> --external`, which reports the word and energy checks but keeps the user's take.
  - Report any line that fails a check (a wrong word, a flat hook) and let the user decide whether to regenerate it on their side.
- **House narrator "Storyteller E": high-energy AND steady (the user's standing choice for every video since Wojtek).** The narrator must sound excited and expressive, never calm. It must also never crackle, and must never sound like it changes between lines.
  - **Everything you need is in `videos/_voice/storyteller-e/`:**
    - `reference.wav`, our own synthetic voice, never a clone of a real person;
    - `cbx_voice3.py`, `adopt_steady.py` and `steady.py`;
    - `README.md`, the exact recipe.
  - Use Chatterbox with `HF_HUB_OFFLINE=1` and `CBX_REF=<abs path>/reference.wav`, exaggeration 0.7 and cfg 0.5.
  - Voice five takes per line: three at temperature 0.8 and two at 0.65.
  - **NEVER time-stretch or pitch-shift the voice: no rubberband, no atempo, no resampling.** This is the user's standing rule since the Jensen video ("It sounds robotic... do not make that mistake again ever"). Stretching every line to 1.15× and shifting it up to 2.5 semitones made the narrator robotic.
    - **Only when the creator asks** (episode 9: "fast... so it's more energetic"): speed up the **whole finished video** from its frames with `videos/lightning-charger/build/speedup.py <factor>`. The picture and the whole mix change together, with the pitch kept, a circular stretch and a crossfaded loop seam. Never stretch single lines, and never without being asked.
    - **Pace comes from the script.** Budget about 2.6 words per second of natural Storyteller E speech: 60–65 s is about 160–170 words, including character lines. When the take is too long, cut words or voice more seeds. Never squeeze the audio.
    - **Steady pitch comes from choosing takes near the narration's natural centre (within 1.5 semitones), never from shifting them.** Voice extra seeds for lines with no take close enough. Narrator moods stay small; deadpan is −0.1, because −0.3 dropped the register.
  - **NEVER ship a flat, emotionless or low-energy voice-over, and the START must be the most energetic part.** This is the user's standing rule since the hole-through-the-Earth video ("lack of reactions, emotions, and not energetic... the start is not energetic. Do not make this mistake ever again").
    - **The reference clip sets the delivery.** Chatterbox copies its energy as well as its timbre. Before any take, measure the reference with `videos/_voice/storyteller-f/energy.py`. It needs at least 6 dB of punch, like Storyteller E's `reference.wav` (6.7 dB). A calm reference (F3's original Kokoro clip, 3.3 dB) gave a flat narrator.
    - **For a new voice, make an energetic reference first** with `storyteller-f/mkref_hype.py`: a reaction-filled read at high exaggeration, conditioned on the timbre clip. Keep the punchiest take that still sounds like the voice.
    - **Write for reactions.** The spoken `say` text uses exclamation marks, "?!" on hooks and "..." for dramatic beats, while the caption words stay the same. Give narrator lines only lively moods (excited, amused, proud, sly). No neutral, deadpan or warm lines.
    - **`adopt_steady.py` rejects a flat take** like a wrong word:
      - any narrator take needs at least 5.5 dB of punch and 6 st of pitch range;
      - the opening line needs at least 6.5 dB and 8 st.
      - Every approved energetic Storyteller E line measured at least 5.9 dB.
    - **Before delivering,** run `energy.py` on `audio/vo` and report the numbers next to Storyteller E's (median punch about 7–8 dB).
  - **Pick with `adopt_steady.py`.** It rewards real intonation and penalises voice cracks and crackle. The only edits it makes:
    - trims silence at the ends;
    - shortens inner silences (never speech) to 0.35 s;
    - cuts a murmur after the last word;
    - applies one gain (speech RMS 0.1) and a −1 dBFS safety limiter;
    - adds 10 ms fades;
    - maps caption timings onto the script words.
  - **Never level the voice hot and squash it with a limiter.** That was the "crackled" voice the user heard. Never save float takes over full scale to 16-bit either.
  - **Gate the voice before showing it:**
    - `steady.py`: 0 clips, crackle mostly under 10, narrator lines within about 1.5 semitones of each other (natural, never shifted);
    - `voice_qa.py`: every line OK.
- **Turnaround views (house style since the Wojtek video):** never a single fixed three-quarter drawing.
  - `makePerson` works out the view angle (0 front, 45 three-quarter, 90 profile, 180 back) from the character's yaw and the camera, and passes it to the draw functions as `s.view`.
  - Every face and body feature is keyed at front, three-quarter and profile with `viewOf(a).k(front, 3q, profile)`. The back half mirrors that layout, and faces fade out as the head turns away.
  - Back views get hair, ears, a back seam, and a tail for animals. Forward-reaching arms hide behind the body.
  - Use `maxView` on the main characters in emotional beats so their faces stay readable. Let extras turn fully away.
  - Check new characters with `build/test_views.html`: `node snap.js test_views.html out.jpg`.
- **Colourful, well-lit worlds (house style since the Wojtek video):** never grey or flat.
  - Give every world a strong time of day: a sunny afternoon, golden hour or sunset.
  - Use a coloured sun, sky and hemisphere light, light fog, and cloud cards tinted to the light.
  - Add a per-world colour grade (saturation, contrast, warm gain).
  - Fill the foreground with life: instanced grass tufts, flowers or poppies, leafy trees, palms, colourful houses.
  - Put normal maps on the ground and rocks.
  - Helpers live in `videos/wojtek-bear/build/lib/nature.js`. The grade pass is in `main.js` and reads `W0.grade(t)`.
- Draw each character as a flat 2D puppet on a canvas texture, mapped onto a plane in the 3D world. Use separate layers for the head, torso, arms and legs: thick black outlines, flat fills. **2.5D shading (the user's standing choice since the Wojtek video):** each part between ink lines gets soft rounded volume. The method: a blurred height map made from the drawing at three blur sizes, a Sobel-style normal, and the scene's sun as a raking key light. Flat areas keep their designed colour and ink stays black, so characters read as rounded cut-outs, never 3D models. The code is `makePerson` in `videos/wojtek-bear/build/lib/puppet.js`, and the world calls `setPuppetLight(sunDir)` each frame. The plane turns to face the camera on its vertical axis only, so the character stands on the ground and casts a real shadow (draw the shadow from an alpha-tested depth material).
- **Breathing, always.** No character is ever frozen:
  - the chest scales ±2 % on a 3–4 s cycle
  - the shoulders and head rise 1–2 px with each breath
  - blinks every 2–5 s, at random but seeded
  - a slight idle sway
  - big breaths before shouting, and a fast pant when scared
- **Faces carry the story.** Every line gets an emotion: brows, eyes and mouth change with the beat.
  - smug: half-lids, a one-sided smile
  - shock: pupils shrink, the jaw drops, sweat drops
  - rage: red face, V-brows, vibrating
  - fear: wobbling pupils, teeth showing
  - deadpan: flat line mouth
  - Overlays sell the emotion: steam from the ears, anger veins, a question mark, sparkles.
  - Hold an expression at least 0.4 s, and ease between expressions over 3–5 frames.
- **Mouths move with the voice.** Flap the mouth from the line's amplitude envelope: closed, half or open.
- Characters still obey physics. Feet are planted on the ground plane (no floating), held props are pinned to the hand layer, and jumps and falls follow ballistic arcs with squash on landing.

**World: as real as the renderer allows.** Use PBR materials with real textures (wood grain, brick, rust, fabric), sky and environment lighting, soft shadows, volumetric light shafts, dust motes, fog depth, wet reflections and depth of field (`BokehPass`) on close-ups. The contrast between the real world and the flat characters is the look.

**Camera: butter smooth, with motion blur.**
- Motion blur is always on: 4–6 sub-frames over a 180° shutter, so half the frame interval. Use more sub-frames when the camera's screen-space speed is high. Never set it to 1 sub-frame "to avoid ghosting". If something ghosts, the move is too fast, so slow it or ease it.
- Use a centripetal Catmull-Rom path for the position and a separately smoothed look target, so the subject never jerks in frame.
- Every key eases in and out, and nothing changes direction instantly.
- Limit acceleration: no frame-to-frame change in angular velocity above about 15 °/s².
- Add a gentle handheld float: 2–3 low-frequency noise octaves, ≤ 0.3° in rotation.
- Whips last 0.25–0.4 s with heavy blur, and land with a 2–4 frame settle.
- Check smoothness numerically (`check` prints the peak camera jerk) as well as on the contact sheet.

**Curiosity: the viewer must always wonder "what happens next?"**
- **The hook (0–1.5 s)** shows an impossible or absurd result before it is explained ("They strapped bombs to bats."). It must make one question unavoidable: how? why? did it work?
- **An open loop at least every 5–8 s.** Answer one question only after asking the next one:
  - "But there was one problem…"
  - "Then something nobody expected happened…"
  - "And that's when it went horribly wrong."
  - "It worked… almost too well."
- **Visual teases.** Show the thing before naming it: a shadow, a crate with a label half-visible, a character staring at something off-screen.
- **Escalate stakes each beat.** Each turn is bigger, weirder or funnier than the last.
- Save the twist for 70–85 % of the runtime, then loop the ending straight back into the hook.
- **Test it.** Read the script line by line and ask "would I swipe here?" Rewrite any line that only gives information without raising a new question.

## Transition toolbox (the camera move IS the transition)

Use a different one at every scene change; pick the one the action motivates:

| Transition | How it works | Best for |
|---|---|---|
| **Fly-through / push-through** | Camera flies into an object filling the frame (hole, wall, door, window, eye, puddle, photo, gauge glass) and emerges in the next scene | Location change, entering a memory/metaphor/brain |
| **Whip pan / whip tilt** | Fast swing with motion blur, lands on the new scene | Following thrown/poured/moving things, quick jumps |
| **Follow-the-object hand-off** | Camera chases a moving object (bullet, cart, car, bomb, oil stream) which carries it to the next place | Action, cause → effect |
| **Crane up / drop down** | Rise into sky/aerial, descend into new place or time (day→night, "next morning") | Time jumps, scale |
| **Orbit reveal** | Circle a character/prop; the background behind becomes the next scene | Dialogue → consequence, prop focus |
| **Pull-out reveal** | Pull back from close-up to expose new context (cross-section, other side of wall, huge army) | Twists, scale reveals |
| **Dive-in / dive-out** | Continuous zoom into macro/exploded diagram/cross-section, then back out | The "why" explanation |
| **Match move** | One unbroken motion while the world changes underneath (tunnel → vault) | Spatial continuity |

Hide every scene seam inside the move: motion blur on whips, a solid/dark object filling frame on push-throughs, sky/ground filling frame on cranes. Match **velocity and direction** at every hand-off so motion never jerks.

## "They Laughed" stories (the storytelling style from episode 16; use this for every new episode)

**Full guide:** `videos/_style/laughed-at-style.md`. The research behind it is in `videos/_style/ricks-clips-storytelling.md`. The user said: "replace our storytelling style with it." We use the structure only; the stories, characters, titles and wording are always our own. **The visual style does not change.**

- **The story:** a true, little-known story. Someone did something that looked crazy, people laughed, and they were right. The action fits in one picture, and the science is simple.
- **The cast:** the hero is a real person drawn as a generic cartoon figure (never their real face). **Our host is the loudest mocker**, who gets cockier each time and takes the payoff.
- **The narration:** the user's voice as one energetic storyteller, third person, past tense, short sentences. The host's mocking lines are quoted.
- **Length:** 56–65 s, about 170–200 words.

| # | Beat | ~Time |
|---|---|---|
| 1 | Weird action: one plain 9–14-word hook with the reason hidden, no date. Frame 1 shows it. No title text. | 0–3 s |
| 2 | The laugh: the host's quoted mocking line; the crowd laughs; the hero stays calm. | 3–6 s |
| 3 | "You see,": the trick explained once, early, through an everyday thing. | 6–15 s |
| 4 | "Nothing happens" ×3 (each true): the host gets cockier each time. | 15–40 s |
| 5 | Clue, then payoff: shown, not explained, landing on the host. | 40–55 s |
| 6 | The last line, with no moral, then the spoken A-or-B question (answered by frame 1 on the loop). | last ~5 s |

"Still genius." is retired. Motion, pace, sound and the growth rules below are unchanged.

## Big-Brain What If? (episodes 8–15; RETIRED from episode 16)

**Full guide:** `videos/_style/big-brain-style.md`. It covers the research, the beat sheet, the writing rules, the motion rules and the don't-copy list. It blends Semigenius' storytelling (a confident character, a ritual catchphrase) with Zack D. Films' storytelling and motion (the first-second "contract", one new visual per second, cause → effect, the science shown). It does **not** copy either channel's look.

**The premise:** you (the host) have a "genius" plan. The world shows what physically happens. Science proves you half right and very wrong. A true twist, then the catchphrase loops back into the plan. It runs **33–38 s** (about 90 words; 40–50 s before episode 15), and your voice speaks **in the first person** as the character.

| Time | Beat |
|---|---|
| 0–2 s | Cold open mid-action: you state the plan with total confidence, ending "...Genius." No title text on screen (the user's rule from episode 14: it distracts viewers). |
| 2–6 s | Your half-true "genius" logic, in 2–3 quick visuals. |
| 6–36 s | The consequence chain: one cause and its visible effect per line; something new every 1–1.5 s; cross-sections, x-ray and slow-mo; 2–3 half-right beats. |
| 36–44 s | The true twist (sourced). |
| 44–50 s | The catchphrase **"Still genius."** (the creator's pick), then the loop into frame 1. |

**Motion: fast, but still no hard cuts.**
- **Whip-pans:** join kind `whip`, a 6–8-frame blur smear.
- **Snap zooms** with overshoot.
- **Slow-mo:** the world clock separate from the voice clock (`SLOWMO` in `world.js`).
- **Weighted motion:** anticipation and follow-through, squash-and-stretch, impact frames.
- **Pace check:** the `BEATS` list plus `kit/antigravity/tools/pace_check.py` (no gap over 1.5 s).

## Story formula (60–65s), the older format (episodes 1–7 and the "master plan" videos)

| Time | Beat | Notes |
|---|---|---|
| 0–2s | **Hook** | A weird action shown *and* narrated at once: "He poured cooking oil into the sea." / "He drilled 82 holes in a board." Numbers help. Camera already moving fast; 3–5 subjects passed in the first 5s. |
| 2–15s | **Stakes** | Pull-out/crane reveal of the threat or situation (army, rival, race, con). |
| 10–30s | **Doubt / mockery** | Boss or rival laughs at or forbids the hero. Comedy: slaps, rage face, steam from ears. |
| 20–45s | **Escalation** | Plan executed or problem worsens; usually a night/rain/storm sequence for tension. |
| 40–55s | **The why** | Dive into macro / cross-section / exploded diagram / POV demo / visual metaphor (brain as a control room, soup bowl as ocean). Slowest camera drift, 4–7s. |
| 55–65s | **Payoff** | Rival/enemy destroyed (explosion, mushroom cloud, derailment, giant wave) while hero stands deadpan in foreground. Loop the last line and frame into the first (see Retention). |

**Titles:** "Why [X] …", "How [X] …", "The [noun] Who/That …". Best topics: a clever trick + real science. Pure emotional drama underperforms — keep it comedic.

### Story type 2: "You're [famous person]... the master plan" (the user's pick for next videos)

The reference is the "Afterhour Theory" channel. Its master-plan shorts get 1–4M views:
- "What If Elon Musk Took the AI Race to Space?" (4.3M);
- "ChatGPT, Claude, Gemini and Grok Ran Towns" (1.3M);
- "How Facebook will win the AI race?" (1.2M).

**Make it OUR OWN (the user's standing rule): take the idea, never copy the reference.**
- Don't reuse its lines, catchphrases or re-hooks, such as "secret master plan", "Still not enough?" or "not even halfway".
- Don't reuse its look (white low-poly), its music, or its title wording.
- Write fresh lines in our voice. Use our 2.5D puppets, colourful 3D worlds, butter-smooth camera, word captions, top title card and Storyteller E.

**The engine is a chain of needs, in the second person.**
- **Open with the viewer in the hero's shoes,** with a paradox and the payoff word last. For example: "You're Jensen Huang. You sell chips for video games... and you're about to win the AI race."
- **Each beat is a real problem plus the real move that solves it.** Each move creates the next problem. The camera flies from one to the next with no cuts.
- **Escalate in scale and time** (a diner booth, then a lab, then the world). Re-hook every 10–15 s with our own lines: a setback, a doubter, or "Then, 2012."
- **End on a line that loops** straight back into the hook.

**Facts.**
- Every real step must be true: real dates, real numbers, real company names. Don't retcon. For example, don't say he "started Tesla": Musk invested in and led Tesla, and the founders were Eberhard and Tarpenning.
- Label speculative steps clearly in the script ("Rumoured", "If it works", "The plan"). Speculation rides on top of facts and never replaces them.
- **Never put invented quotes in a real person's mouth.** Never make claims about their private life (affairs, crimes, health). Keep them as respectful, comic caricature puppets, with no logos or trademarked designs drawn faithfully.
- Check current facts with WebSearch at the script stage. AI-race news changes monthly.

**Topics that fit:**
- tech founders' master plans (Musk, Huang, Zuckerberg, Bezos, Jobs);
- "How [company] will win the AI race";
- near-death company comebacks (Tesla and SpaceX in 2008, Apple in 1997, Nintendo before games);
- "What if [AI or tech] ran [a town, country or planet]" thought experiments, clearly framed as hypothetical.

**Standing user rule from the first long video (15 Dec 2026): no repeated words, no crackle at cuts.** The user said: "the full audio sometimes crackeld, repeating the same word twise between cuts. fix those... and remenber to do not make this mistake ever again."
- **Cause:** a line's start was allowed to back up 0.25 s past its own border, into the last word of the line before it. That word was then heard twice, and the chopped fragment sounded like a crackle (heard at 3:41, "all... all").
- **Rule: every line owns its own slice of the take.** Cut once, at a shared border between neighbouring lines: the middle of the longest real silence between them, or else the quietest 10 ms. A line never reaches past its border; no sample of the take is ever used twice. `split_voice.py` (everyone-gone) does this and reports `0 overlaps`.
- Use 18 ms squared fades at line edges and 6 ms fades at pause cuts. Clean the take with a conservative de-click (`adeclick=t=10`); it never changes pitch or speed.
- **Gate before showing the voice:** run `kit/antigravity/tools/voice_check.py <full.mp3> <script words>`. It speech-to-texts the whole track, aligns it with the script, and fails on any REPEATED, EXTRA or MISSING word; each hit is confirmed again on a 10 s window. Ship only at 0 repeated, 0 extra and 0 missing; spelling differences (7/seven) are fine.

**Standing user rule from the first long video (15 Dec 2026): no empty sets, real props everywhere.** The user said: "visuals are lack of props and sometimes empty and not enough realistic... do not make this mistake ever again."
- Every set is dressed like a real place before the storyboard. Use `lib/eg/dress.js` (batched props, a few draw calls):
  - **Streets:** lamp posts, bins, benches, hydrants, news boxes, bike racks with bikes, planters, bus shelters, meters, bollards, street signs, tree pits with street trees, lane paint, manholes, stains, parked cars along both kerbs, shop fronts with lit interiors, awnings and generic signs (CAFE, BAKERY... never brands), fire escapes, and rooftop tanks, AC units and antennas.
  - **Interiors:** the full furniture of the room, plus small things on surfaces (mugs, papers, plates, a kettle, a clock, posters, lamps, curtains, art).
  - **Close-ups:** put something to look at near the subject (spilled cereal by the rat, litter on the platform).
- Props are placed after the camera path is known; none is placed within 1.2 m of any camera position (`SET.C.dressUp(camPts)`). Trees near the lens are hidden.
- Review the contact sheet for **emptiness**, not just errors: a frame showing mostly bare floor, wall or sky gets props or a new angle.

**Standing user rule from the first long video (15 Dec 2026): the host is never a statue.** The user asked: "Why our character didnt do anything and just stand in there?"
- **Cause:** most host shots gave only one fixed arm pose plus a small idle sway. The host didn't walk, his mouth didn't move with the voice while he faced the lens, and his hands stayed still while he spoke.
- **Every host shot is written as a small action list that follows the words:**
  - **Move:** walk in, stop, turn, look around, lean.
  - **Act out the key words:** show the object to the lens, count with a finger, a hand on the chest for "me", a shrug, raise the remote to press it.
  - **React:** a flinch or recoil at a shock, a change of expression on the beat.
  - Nothing holds the same pose for more than about 2 s.
- **Facing the lens while a line plays:** lip-sync (`talk: talkAt(t)`) and talking hands on the free arm. In `everyone-gone/lib/world.js` both are automatic whenever `camLook` is set; `noGest` turns the hands off.
- **Walking in a crowd:** the crowd is pushed clear of the host's path, of the lens-to-host line and of each other (`crowdBlocks` + the pair check in `sets.js`). Nobody walks through anybody.
- **Before a preview or full render:** render stills at the key words and check that each one shows a different action.

**Standing user rule (15 Dec 2026): the thing the line names must be plainly visible, and on-screen icons last as long as their effect.** The user said: "station not flouding. We cant see tht. And the fast forward icon is disappear before the effect end."
- **Cause:** the subway's water was hidden behind the stopped train and was a dark floor-like grey; the ⏩ faded after 0.7 s while the fast-forward rush ran about 2.6 s more.
- **Every shot's subject (the water, the fire, the decay...) fills a good part of the frame**, unblocked, in a colour that reads as that thing, and visibly moves or changes during the line (a rising flood with a current, pouring leaks, floating litter).
- **An icon or effect marker stays up until the effect it marks has ended**, then fades.

**Standing user rule from the first long video (15 Dec 2026): captions below, lifelike motion, realistic world, fast renders.** The user said: "captions should be below, not above it the video. and make characters animations more accurate to real human. but dont change there visual style. and the world needs to be realistic while character stays the same. render fast."
- **Captions at the bottom:** this replaces "captions on top" from episode 17. The word-by-word captions sit in the lower part of the frame: centre at about 80 % of the height on 16:9, and at about 72 % on 9:16, clear of the platform's bottom bar. Tags, timers and stamps move to the upper half. The focus check's "under caption" zone moves with them.
- **Lifelike motion, same look:** the host and other characters keep exactly their current design: model, proportions, clothes, colours and face. Only the motion gets more human:
  - real walk cycles (heel strike, hip sway, arm counter-swing) and weight shifts;
  - motion arcs, eased joints and follow-through;
  - natural blinks and eye darts, breathing, and a slight lag on hand gestures;
  - no robotic straight-line moves or frozen poses.
- **Realistic world, stylised character:** environments use the realistic world kit (physical sky, PBR materials, grass, fog, film finish), and the characters stay in their own style.
- **Render fast:**
  - use the fewest samples that still look clean;
  - turn off costly passes (AO, DOF, motion-blur subframes) where they don't show;
  - render at the delivery size only, and in parallel chunks;
  - re-render only frames that changed.

**Standing user rule from episode 17 (12 Dec 2026): captions on top, an ultra-realistic world, characters that feel alive.** The user said: "Only the caption need to be on the top of video. And make the world ultra realistic now on and character acting naturally, natural moment and feels like alive."
- **Captions at the top:** the word-by-word captions sit in the upper part of the frame (centre at about 20 % of the height, below the platform's top bar). Only the captions go up there: fact tags, timers, stamps and the closing question sit in the lower half, and the corner tag stays small. The focus check's "under caption" zone moves with them (`render.js check`).
- **Ultra-realistic world:** build every world with `lib/real.js` (physical sky and image-based lighting from it, terrain with normal and roughness maps, instanced grass, fog and haze, PBR materials with real textures: wood grain, rust, paper fibre, sand ripples) and finish with `makeFilmComposer` (AgX, GTAO, depth of field, grain). No flat colours, no toy-coloured props, no pastel walls; natural muted colours lit by the scene's own sun or lamps.
- **Characters feel alive:** nobody stands still. Always breathing, small weight shifts between the feet, slow head drift, eye saccades and natural blinks; gestures start with an anticipation, overshoot slightly and settle; heads lead turns and the body follows; laughs shake the shoulders and torso; poses blend over 0.3–0.5 s, never snap. The host's look stays the same (look test before any change).

**Look update (standing user rule from episode 9, 9 Dec 2026): the WORLD is realistic.** The user said: "Update visual quality of the world to realistic. And fix characters facial reactions. Dont hold the cup always."
- Build worlds with `lib/real.js` (first in `videos/lightning-charger/build`): storm or daylight sky shader with image-based lighting (PMREM from the sky), terrain with normal and roughness maps, instanced grass, rain, fog, and PBR metal, rubber and glass. Finish with `makeFilmComposer`: AgX tone mapping, GTAO, depth of field, bloom on hot sources only, grain and a slight chromatic fringe. Use muted, natural colours lit by the scene's own light, not pastels.
- The host keeps their 3D look-alike look; any change gets a look test first.
- **Faces:** use the Big-Brain reaction set in `EXPR` (`smug`, `deadpan`, `excited`, `ohno`, `nervous`, `sheepish`, `proudChin`), with a one-brow raise (`skew`), an "O" mouth (`round`), a teeth grimace (`teeth`), cheek raises (`cheek`) and a jaw drop (`jaw`). Every line gets a readable face.
- **Props:** nothing in the host's hand unless the line needs it (no mug by default).
- **Contact (standing user rule from episode 9: "Characters dont ever sink to objects", after the host sat inside the sofa):** no character's body may be inside a seat, a prop, a wall or the ground, and no character may float (except for a deliberate jump).
  - Size seats and furniture to the character's measured seated body, never the reverse. In `human.js`, with `sit = s`: seat contact = `s − 0.077`, soles = `s − 0.437`, back 0.124 m behind the hips, knees 0.384 m ahead. So the cushion top is `s − 0.077`, the backrest face is 0.13 m behind the hips, and the cushion front is at most 0.31 m ahead of them.
  - Stand characters on the **rendered** ground (raycast the terrain mesh under the whole boot footprint), plus how far the soles reach below the origin, measured after `root.updateMatrixWorld(true)`. Cables and props also rest on the rendered ground.
  - Hands that touch a prop hold beside it, not through it. When moving between poses, move the hand away first and then up.
  - `world.update()` returns `actors: [[name, root, {air}]]`, and `render.js check` runs the **contact test** on every frame (`SINK ... SINKS into ...`, `... below the ground`, `... FLOATS ...`). It must report 0 frames on **all** frames, not a sample. Prove it works once per episode by deliberately sinking the pose: the check must fail. A world that doesn't report `actors` has not been checked.

**Look (standing user rule since the Netflix video, worlds superseded by the rule above): 3D look-alike characters in vibrant, high-detail 3D worlds.** The user said: "When creating visuals create characters in 3d too and mostly same as the real person we describe and use vibrant high detailed backgrounds."
- Characters are full 3D (`lib/human.js` in `videos/netflix-master-plan/build`): a sculpted head (brow, sockets, cheekbones, nose, muzzle, chin), real 3D eyes with blinking lids and look-at, 3D brows, a hair cap with combed grooves and strand-broken edges, beards, a painted face layer for mouth and expression lines, outfit painted on a lathe torso, and hands with five jointed fingers.
- **Likeness:** build each real person from public reference photos (Wikimedia Commons): head shape, hairline and hair colour and volume, baldness pattern, beard, eye colour, signature clothes. Age them across the story when it spans decades (for example `reed` to `reedOld`: hair greys, goatee appears). Stylised animated-film look, never photoreal. Real people still never speak invented lines; they react.
- **Worlds:** vibrant and dense: pastel or saturated colour, golden or blue-hour light with long shadows, lit windows, foliage made of leaf cards (not faceted blobs), props everywhere (fences, flowers, cars, poles and wires), a gradient sky with clouds and a sun glow, and a saturation and contrast grade with a soft vignette.
- Show the user a look-test still (turnaround plus an in-world frame) before the storyboard whenever the look changes.
- The hero is the viewer ("you"), so the hero looks at the camera on every "you". Captions and Storyteller E stay the same.

## Humour: "semi-genius" funny (the user's standing ask, from episode 7)

**From episode 8, the host *is* the joke's engine:** a confident, half-right "big brain" who speaks in the first person (see Big-Brain What If? above). The science stays smart and the plan is the funny part. The host is never fully stupid, never mean, and never swears.

**Funnier topics first (the user's standing ask, from episode 15).** Pick the topic for the laugh, then check the science.
- **The plan must be silly on its face:** a lazy, greedy or petty everyday shortcut (homework, chores, school, food, pets, sleep, the bus), said with total confidence. If the premise alone doesn't make someone smile, pick another.
- **The consequence is a visual punchline,** not just a fact: baby you eating the homework beats a chart. Plan at least one big "THE reaction" moment and one running gag per episode.
- **Relatable beats epic:** a kid's bedroom, a kitchen or a classroom is funnier than space or the deep sea, unless the plan is absurd (sneezing to the space station).
- **Comic characters:** pets, babies, a smug animal, an object with a face. Silly but true facts (radioactive bananas, you can't tickle yourself) beat scary ones.
- **Aim for 5+ jokes per script** (about one every 8 s), not 3. Still family-friendly: no gross-out for its own sake, nothing mean, no swearing.
- When offering ideas, rank them by how funny they are and say why each one is funny.

Every episode must be funny in a clever way: the joke lands *because* the fact is true. Never silly for its own sake, and never mean.
- **Script (Stage 1):**
  - At least 3 smart jokes per script, about one every 12–15 s.
  - **Deadpan understatement:** "Your red mug? Grey." "He was fine."
  - **A true fact said like a punchline:** set it up as scary, then land it as absurd.
  - **One twist the viewer didn't see coming.** It must be real (e.g. the plastic bag at 10,898 m).
  - The host is confident and a little clueless. The science is the smart part; the host is the funny part.
- **Visual gags (Stage 3), which never need a re-record:**
  - **Objects with feelings:** a face that reacts to the science (the foam cup goes HI! → UH... → HELP!).
  - **Pay off the fact visually:** the snowman stuck upside down on an upside-down Everest.
  - **The host reacts physically:** coffee jumps at the BANG; a plaster goes on their own glass after "a window cracked".
  - **A running gag** that stays on screen (the plaster stays for the rest of the dive).
  - **Funny print on props:** generic text only, no brands ("THANK YOU! HAVE A NICE DAY").
  - **A frame-1 Easter egg for the loop:** the ending's object is already in frame 1, so a rewatch pays off.
- **Rules:**
  - The facts rule still wins. A gag may exaggerate a picture (label it as a cartoon in `camera-path.md`), but never a number.
  - Gags must not steal focus from the line being spoken; at most one gag per beat.
  - List every gag in `camera-path.md` under "Comedy pass".

## Growth rules: views, stay-to-watch, likes, comments (the user's standing ask, from episode 15)

Our numbers: stay-to-watch is strong (72–74 %); likes and comments are weak (about 1 % of views); the biggest hit (7.5K) was a big, simple "everyone on Earth" question.
- **Length 33–38 s (about 90 words).** A higher share watched, and the loop comes round sooner.
- **Frame 1 is the funniest image,** not just the setup (the fish already staring at you).
- **Hide a frame-1 Easter egg** that pays off at the end (a tiny "BREAKFAST 5:00" note on the bowl). The pinned comment asks "Did you spot it?"
- **The twist lands in the last ~10 s,** so viewers stay for it.
- **End on the biggest laugh,** then the catchphrase, then the loop. The last 5 seconds decide the like. Never end on a dry fact.
- **The comment prompt is an A-or-B question** ("Would you trust a fish to wake you up? YES or NO 👇"), never open-ended. The pinned comment repeats it.
- **Speak the question as the very last line, after the catchphrase** (the user's idea, from episode 15): "...Still genius. Would you trust a fish to wake you up?" Word it so frame 1 answers it on the loop ("I'm hiring my goldfish..."). A question asked out loud gets more comments than one only on screen, and it doesn't break the loop.
- **No like or subscribe cards and no spoken "like and subscribe":** they break the loop.
- **Topics:** prefer big, simple questions everyone has an opinion on, made funny (see "Funnier topics first"). Sequels to hits get paired with a related-video link.
- **`publish.md` ends with an upload checklist:**
  - upload at a regular time (3–4 videos a week);
  - set the related-video link (sequel or pair);
  - pin the A-or-B comment;
  - reply to the first comments within an hour;
  - post the same file to TikTok and Reels with the caption given.

**From episode 16, the storytelling is "They Laughed"** (see that section above): 56–65 s, and the growth rules here still apply. The 33–38 s length and the catchphrase were for the retired Big-Brain format.

## Retention: stayed-to-watch and average view percentage

Viewers decide to stay or swipe within about the first second (that's stayed-to-watch). Average view percentage is lost to dead air and to an ending that signals "over". Plan for both in the script, before anything is built.

1. **Frame 0 is the hook.**
   - The subject is already on screen, the camera is already moving, and the caption is visible.
   - The voice starts at 0.0 s.
   - No title card, logo, establishing shot or 0.3 s lead-in.
2. **The hook line is a paradox with the payoff word last.** "This warship's secret weapon... was a cat!" works. A scene-setter like "In the age of sail..." does not. Don't fully answer the hook before about 70 % of the runtime.
3. **No dead air.**
   - Voice covers at least 75 % of the runtime.
   - No silent gap is longer than 0.6 s; most are about 0.3 s.
   - Pace comes from tight writing and short pauses, never from speeding up the voice. Natural Storyteller E reads about 2.6 words per second, and pauses are capped at 0.35 s.
   - Action that needs time (a hunt, a chase) plays *under* narration, not in silence.
4. **Re-hook every 10–15 s** with an open loop: "But there was one problem...", "And that's when...", "Then... the cat went to work."
5. **Short beats padded.** Aim for 45–55 s unless the story truly needs 60. Cut a beat rather than stretch one.
6. **Loop the ending.**
   - The last line runs into the first, e.g. "And that's exactly why..." then "this warship's secret weapon... was a cat!".
   - The camera ends on the framing of frame 0.
   - Under 0.3 s after the last word. No fade to black, no outro, no "subscribe" card.
   - Set `"loop": true` in events.json so the renderer skips the end fade.
7. **Something visibly changes every 1–2 s in the first 5 s:** a new subject, a reveal, or a whip.

**Measure it before you render.** Run `python3 retention_check.py`. It reads events.json and the voice durations, then reports:
- when the first word starts
- words per second
- voice coverage
- the longest gap
- the tail after the last word

Every line must say OK before you render.

For reference, the Ships Cat video scored first word 0.30 s, 2.35 words/s, 66 % coverage, a 2.8 s gap and a 2.0 s tail. That is the failure mode to avoid.

`warp.py` is an optional rescue for a timeline that is already built: it speed-ramps the silent gaps up to 2.4× with eased ramps, never a cut. It needs a re-render, so fix the script instead whenever you can.

## Channel lane: the "What if?" series (episodes 1–15; from episode 16 the user switched to "They Laughed" true stories, same look)

The user said: "Lets lock in to what if." Every new video is a **"What if?" episode** unless the user explicitly asks for something else. No more war animals, master plans or company stories by default: a single lane lets YouTube find one audience.
- **Variety comes first (from 23 Dec 2026, overrides the fixed formats below):** the user said "Dont make every video like a template video." Read `videos/_style/variety-rules.md` at Stage 1: a new story shape, opening, ending and tune each time, and "What if" in at most 1 title in 3. The host and the look stay the same (`videos/_brand/brand.md`).
- **Series file:** `videos/WHAT-IF.md` holds the format, the episode list (with stayed-to-watch once known) and the topic backlog. Update it with every episode.
- **The animation style does NOT change** (user: "without harming the animation style"): 3D look-alike characters, vibrant high-detail worlds, one butter-smooth camera with no hard cuts, word-by-word captions, soft piano. (No title card on frame 1 since episode 14: the user found it distracting.) The fixes below are about the hook, the voice and engagement, never the look.
- **Never re-render or re-encode a finished, delivered video** to retrofit a fix (user: "Do not rerender the balloon video"). Fixes go into the next episode.

**Episode format (33–38 s from episode 15):**
1. **Answer-first cold open at 0.0 s:** the shocking number plus "you". No title text on screen (since episode 14); the YouTube title carries the question. The camera is already moving. The voice is at its MOST energetic here (`adopt_steady.py` enforces at least 6.5 dB of punch on the opening line).
2. **Then a question that opens the curiosity loop:** "So why hasn't anyone done it?" or "But here's the catch."
3. **Work it out with real numbers.** A new "wait, what?" number every 4–5 s, each with an on-screen tag.
4. **A true twist at about 70 %:** the real-world thing that actually happened.
5. **A loop line** that lands straight back on the hook, with the last frame equal to frame 1.

**Recurring pieces (they build the series and speed up production):** the same mint-and-coral house, street and backyard from the balloon-house build. Reuse them by copying the latest episode's `build/lib` (since episode 3: `videos/earth-stops-spinning/build/lib`) into each new episode, then add only the new set pieces.

**Main character (user rule since episode 3: "For future videos. Make a 3d character of me and make me the main character in current style."):**
- From episode 4 on, the hero who plays "you" is the channel's creator: `PRESETS.host` in `lib/human.js`.
- Set it in `world.js` with `PRESETS.you = PRESETS.host` (or `makeHuman('host', 1)`).
- The look: warm brown skin, dark brown eyes, black hair swept up with volume, a short trimmed beard joined by sideburns, large clear crystal glasses (`glasses`), and a black short-sleeved polo (`outfit.kind: 'polo'`, `sleeves: 'short'`) with jeans and white trainers.
- Look tests: `build/turn.html?who=host&close=1&expr=smile` (turnaround) and `build/host.html` (backyard hero and portrait), both through `node snap.js`.
- Episodes 1–3 keep the old made-up homeowner in the blue tee; never re-render them to swap the character.
- Keep the creator's reference photo out of the repo. Only the stylised preset and look-test renders are stored.

**Engagement:**
- **Comment prompt, drawn IN THE ENGINE during the last line** (part of the normal render, never added afterwards). Use the thumbnail pill style (red #FF3B4E, white outline, Inter Black, two lines) at about y = 1430, under the captions and clear of the Shorts UI (the bottom ~360 px and the right edge). It fades out before the loop point. For example: "WHAT SHOULD WE / LIFT NEXT? 👇".
- The pinned comment asks for the next "What if?". Use the best answer as a future episode and credit the commenter.
- Every publish.md: put the series title on the "What if?" playlist and make a house-style thumbnail with `videos/_thumbs/thumb.py`.
- **Grid-safe covers (user: "See my channel looks ugly"):**
  - keep thumbnail headlines within the middle 82 % of the width, so neighbouring tiles in the channel grid never merge;
  - build them with the series template `videos/_thumbs/whatif_thumb.py`, which asserts the safe zones (pill y 640–1560, nothing important below 1600) and writes a grid preview to look at;
  - never use a random mid-video frame as the cover;
  - channel branding is plain and flat (`videos/_brand/`: navy, white and yellow, a "?" in viewfinder corners), with no 3D world or characters.

**Cadence:** aim for 3 episodes a week. Reuse the world kit, keep scripts at about 120–140 words, and voice with at most 3 parallel jobs.

## Cast template

- **Hero:** calm, deadpan, half-lidded eyes; a worker (miner, cook, engineer, prisoner, soldier).
- **Authority:** boss/captain/commander with moustache; panics or rages (turns purple, steam from ears).
- **Rival:** smug rich type — top hat, monocle, suit, toothy grin. Gets destroyed.
- **Crowd:** instanced variants of the base stick figure.

Identity comes from **hat + one signature colour**, not faces. Reactions are big and meme-like: sweat drops, vibrating pupils, bulging eyes, jaw-drop screams, red anger eyes, flame auras, cross-eyes when knocked out.

## World, lighting, colour

- **One era per video** (Old West, feudal Japan, Age of Sail, 1880s railroads, 1920s racetrack, modern prison/highway, dystopian city) and **one hero prop** the explanation hinges on.
- **Day:** hard noon key, crisp shadows, saturated blue sky (~5600K).
- **Interior:** warm tungsten practicals 2700–3200K with volumetric god rays and dust.
- **Night:** deep navy/cyan ambient vs warm orange practicals (teal-and-orange); rain = wet specular reflections. Bloom on emissives.
- **Grade:** saturated primaries, high contrast, era palette; hero's costume colour contrasts the environment.

## Audio

**Music: soft piano, never harsh (standing user rule).** After the Jensen video the user said: "I dont like this gutar background music... like a piano or something so it dont disturb ears... make it less painfull to ears. Remember to not make this mistake ever again."
- **The music bed is a soft felt piano** (pedalled arpeggios, light staccato, music-box highs, rippling sixteenths), with an optional warm felt pad (sine + a little triangle, low-passed around 1 kHz) and a deep soft kick. Change colour per world through the piano's playing style, register and key, not through new harsh instruments.
- **Never use as music:** guitar or plucked strings (Karplus-Strong `pluck`), banjo, square or saw-wave leads, arps or stabs, chiptune, snares, claps or hi-hats in the groove. A stinger is a soft rolled piano chord; a slide or power-up is a short piano run.
- **Keep it low and out of the ear's sensitive band:** music low-passed at about 4.5 kHz and ducked 70 % under the voice; SFX bus low-passed at about 5 kHz; chimes, dings, beeps and sparkles an octave lower (fundamental at or below about 1 kHz) and sine-based; crowd claps band-limited to 0.5–2.5 kHz and quiet.
- **Measure before delivering:** the mix's share of energy in 2–5 kHz must be at least 4 dB lower than a bright mix (Jensen piano mix: −15.8 dB of total vs −11.4 dB for the guitar mix). Integrated −16 LUFS, true peak at or below −2 dBFS.

- Narrator as above. The soft piano bed changes mood per era (gentle ragtime piano for comedy, slow low piano for mystery, bright arpeggios for triumph), builds to the climax and **drops out for comic/dramatic hits**.
- Foley on every camera move and action: whooshes on whips/fly-throughs, impacts, cash, clangs, fuse hiss, slide-whistle stingers on punchlines, sub-bass boom on payoff.

## Staged approval (the user's standing rule)

Make every new video in four stages, and **stop after each one** until the user accepts it. Never start the next stage on your own. Track progress in `videos/<slug>/STAGES.md`.

| Stage | What you deliver | The user checks |
|---|---|---|
| 1. Script | `script.md`: every line with its speaker, voice and mood, a rough time, and what is on screen; facts and sources; two alternative stories | Story, facts, wording, hook, ending |
| 2. Voice-over | `voice/` MP3s: the full voice track in timing, plus one file per line; the timing table | Naturalness, pronunciation, emotion, pauses. Re-voice single lines on request |
| 3. Storyboard | `storyboard.jpg`: one still per beat, rendered from the real 3D world with the caption burned in; `camera-path.md` | Characters, sets, framing, transitions |
| 4. Video | The final MP4 and `publish.md` (pasted in the reply) | The finished Short |

- Changes requested at a stage are made and re-delivered at that same stage.
- A change to an earlier, accepted stage re-opens it: re-voice only the changed lines, and re-time the later stages.
- Commit and push at the end of every stage.

## Workflow

When asked to make a video, produce these in order (write them as files under `videos/<slug>/` unless the user says otherwise):

1. **`concept.md`** — topic, the real fact/science (verify it's true), title (template above), era, palette, hero prop, cast with hat + colour.
2. **`script.md`** — narration only, **~160–170 words** (natural Storyteller E reads ~2.6 words per second, and the voice is never sped up), hook line first, timed to the story formula.
3. **`camera-path.md`** — the core deliverable. A continuous beat sheet, ~22–28 beats (a new subject roughly every 2.7s). For each beat:
   - `time` (start–end), `narration` words landing here
   - `subject / framing` (it drifts, so give start → end framing)
   - `camera move` (type, direction, speed, easing)
   - `transition into next beat` — **must be a move from the toolbox, never "cut"**, and say what object/motion hides the seam
   - `action / reaction`, `lighting`, `SFX`
   Check: no two consecutive beats use the same transition; the "why" beat is a dive-in with a 4–7s slow drift; impacts have shake.
4. **`prompts.md`** — one generation prompt per beat (image keyframe + image-to-video), each restating the style anchor so characters stay consistent:
   > `Vertical 9:16. Flat 2D stick-figure cartoon character — white round head, black dot eyes, thin black stick limbs, thick black outlines, flat colours — composited into a [stylised cel-shaded / semi-realistic] 3D [environment]. [Lighting]. Camera: [continuous move], smooth eased motion, no cuts.`
   Plus a character sheet prompt per cast member generated first and reused as reference.
5. **Assemble** — generate clips, then stitch so seams fall inside the motion (overlap 4–8 frames and blend on motion blur or a frame-filling object; never butt-cut static frames). Add VO, music, foley, and word-by-word captions. Export 1080×1920, 30fps, H.264, ~60–65s.
6. **`publish.md`, after every video, always.** This is the high-SEO publish pack. Use `videos/ships-cat-60/publish.md` as the model.
   - **Keyword research:** use vidIQ `vidiq_keyword_research` on 1–3 seed phrases if credits allow. Report the volume and competition, and pick one exact-topic keyword plus one or two bigger related ones. Without credits, say so and use best practice.
   - **3 titles:**
     - under 50 characters
     - the main keyword in the first 3–4 words
     - a curiosity gap or "Why/How" question, with one emoji at most
     - the recommended one marked
   - **Description:**
     - The first line restates the hook as a searchable question.
     - Then 2–3 sentences of the real fact, using the keywords naturally. Every claim must be true; skip unverified numbers.
     - Then an engagement question.
     - Then 3–5 hashtags, `#shorts` first.
   - **Tags:** about 20–25 comma-separated tags, under 500 characters, mixing exact, long-tail, broad and related searches.
   - **Pinned comment:** a true bonus fact plus a question that teases the next video.
   - **Cover frame:** use the hook frame at 0.0 s.
   - **Settings:**
     - Category Education (or Entertainment)
     - Not made for kids
     - Altered/synthetic content "No" for clearly animated videos
   - **TikTok and Instagram Reels:** a caption for each with platform hashtags.
   - **Posting checklist:** when to post, reply to every comment in the first hour, don't edit for 24 h, and the title swap to try at 48 h if views stall.
   Show the pack in the reply as well as the file, so it can be copied straight into YouTube Studio.

### Tools

- If the **Higgsfield** connector is available, use it for character sheets (image), keyframes, image-to-video for each beat, and voice/audio; load its preset/workflow instructions first as its server instructions say. Always quote cost and get the user's OK before spending credits on a batch.
- **vidIQ** can score titles/thumbnails and check trends; watching reference shorts costs credits — ask first.
- Use **ffmpeg** locally for stitching, crossfade-on-motion seams (`xfade` with short durations), audio mix, and burning captions (`ass` subtitles with per-word `\t` scale pops). Captions: generate word timings from the VO (e.g. whisper-style word timestamps) then build the `.ass` file.
- When the user says **"build it yourself" / no generation services**, use the local 3D pipeline below (working example: `videos/ships-cat-60/build/`).

## Local 3D pipeline (no AI generation)

**Stack.** Three.js (served locally from `node_modules` through an import map) rendered by headless Chromium through Playwright with SwiftShader (`--use-angle=swiftshader --enable-unsafe-swiftshader`), run with `NODE_PATH=$(npm root -g)`. Kokoro TTS for the voices (`voice.py` v2: one wav per line, plus `lines.json` with durations, word times and mouth envelopes), gated by `voice_qa.py`. numpy for music and SFX (`audio.py`). ffmpeg encodes the frames and the mix. Budget about 2 s per frame per worker; run 4 workers.

**Layout.** `main.js` exports `setup`, `renderFrame(i)` and `check(i)`. Each scene lives in its own `lib/<scene>.js` and returns `{scene, update(t) → {cam, subjects}, bloom, exposure, vignette}`. `render.js render <dir> <frames> <workers>` / `render.js check <out.json> <frames> <workers>`; frames accept `all`, `a-b[:step]` and comma lists of both. Everything is a pure function of `t`, so any frame renders in any order and on any worker.

**Rendering.**
- EffectComposer into a HalfFloat target with 4 MSAA samples: RenderPass → UnrealBloomPass → OutputPass, ACES filmic tone mapping.
- Exposure and bloom are set per scene; an interior with practical lights wants exposure ~1.0, a sunny exterior ~0.6, and the bloom threshold must sit above the sky or the whole frame glows.
- Sky shader plus a PMREM environment map plus a 4096 shadow map from the sun, re-aimed at the camera's focus every frame.
- Gerstner-wave ocean in a ShaderMaterial. The same wave function drives the ships' buoyancy: heave, pitch and roll are sampled at points along the hull.
- Motion blur on every frame: 4–16 sub-frames over a 180° shutter (360° for the fastest whips), more as the image moves faster. The camera is a speed-limited Catmull-Rom path, Gaussian-smoothed over ±0.18 s and never across a join, plus a three-octave handheld float.
- Vignette, captions and flash joins are drawn on a 2D canvas over the WebGL frame.

**Hidden joins.** Change scene inside a frame-filling dark object, such as a hatch (fade to black over 0.2 s), or a bright one, such as a porthole (fade to white). The camera keeps moving through the join in both scenes.

**Camera.** Use Catmull-Rom/Hermite keys `[t, pos, look, fov]` whose values may be *functions of t*: track a moving subject (`() => cat.head + offset`), or ride a moving ship (`() => ship.localToWorld(...)`). Rules learned the hard way:
- A static key next to a fast-moving tracked key makes Hermite tangents overshoot, and the subject leaves the frame. Make neighbouring keys track the same subject.
- 9:16 is narrow: about 29° horizontal at a 50° vertical FOV. Two characters side by side need ~5 m of distance, or line them up in depth.
- Keep the camera at least 0.4 m from walls and ribs. For a side-tracking dolly, fix the camera on a line clear of the walls (`z = const`) instead of an offset from the subject.
- Plan flights between ships around masts and rigging, not through them. A crane past a mast whose look target is behind the mast fills the frame with the mast.

**Characters: 2D puppets (`lib/puppet.js`, the house style since "Bat Bombs").** The older 3D rig notes below still apply to physics: feet planted, hands on held props, ballistic arcs.
- `makePerson(kind)` redraws the character every frame on a 512×820 canvas, mapped to a plane that turns about its vertical axis to face the camera and flips to face its world direction.
  - A `MeshDepthMaterial` with `alphaTest` casts the real shadow, plus a soft contact blob.
  - The flat colours use `toneMapped: false`, tinted by the scene light (warm outside, flickering orange near fire).
- Per frame it takes `{pos, yaw, expr: exprAt(list, t), pose: poseAt(list, t), talk: env, walk, glint, …}`.
  - Breathing (±2 %) and blinks (every 2–5 s, seeded) are automatic.
  - `pant` gives fast breathing; `shake` and `steam` overlays come with rage.
- **Mouths:** `voice.py` saves a 60 Hz amplitude envelope per line, and `talk(who, t)` samples it.
- **Hands:** `world(cx, cy)` maps a canvas point, such as `anchors.hand` or `anchors.mirror`, to world space, so props can be pinned to a 2D hand.
- **Crowds:** `makeBatCloud` draws hundreds of creatures in one Points call over a 4×4 atlas (flight frames, sleeping or awake, silhouettes for far ones). Keep the camera at least 0.8 m from points, because point sizes are capped. Use `makeHeroBat` for close-ups.

**Characters (3D rigs, legacy): no floating, ever.**
- Every person is placed by `place(R, stage, {pos, yaw, fk, feet, hands})`: FK pose, then analytic two-bone **leg IK** to planted feet, then **arm IK** to real world targets (rope grips, rungs, the cat's body, a biscuit, the belly when laughing).
- Feet come from a gait solver (a foot stays planted, then swings with lift) or from explicit step schedules. On slopes and rungs a **pelvis-drop solver** lowers the hips until the lower foot is reachable, instead of letting the foot float.
- Characters are children of the surface they stand on, such as the ship group, so they move with it.
- A carried object (the cat) is parented to the carrier's torso, and both hands are IK'd onto contact points on it: one under the rump, one around the chest.
- Ropes are built through the **solved** hand positions after IK, never through the intended targets.
- Proportions: arms (upper 0.345 + fore 0.365) must reach a cradled cat at chest height. If the checker reports arm IK out of reach, fix the reach or the target. Don't hide it.
- Climbing (shrouds, ladders): the root rides halfway between the feet and the hands' comfortable hang, clamped so the lower foot and the top hand are both reachable. The body follows the real slope of the rigging. Hands lead the feet by about 3 rungs, one limb moving at a time. The first step goes onto the rail.

**Physics.**
- Jumps and pounces use `ballistic(A, B, t0, T)` with `T = hopTime(A, B, apex)`. Drops use `fallTime(h)`. Landings get a squash/recover. Thrown props (a hat) get a precomputed arc with tumble.
- Hanging things (lanterns, hammocks, hams) swing against the hull roll. Ships heave, pitch and roll on the same waves the water shows.
- SFX cue times are computed from the same formulas (fall time, hop time, path length ÷ speed), so a thud lands on the landing frame.

**Crowds.** "Hundreds of rats" needs a visible swarm: 30–40 extra instances that enter through holes along obstacle-free routes, then arrive, feed and leave. Rejection-sample their spots against props, other rats and the camera's near zone. Time each arrival inside the shot by starting long routes earlier.

**Light shafts.** Additive beam planes must fade with view distance (`smoothstep(0.6, 2.2, viewZ)` in `onBeforeCompile`), or the camera passing through them washes out the frame. Emissive sky holes and portholes need intensity ≲1.5 or bloom turns them into blank white rectangles.

**Verification, before any full render.**
1. `render.js check out.json 0-1799:3 4` checks, per frame:
   - line of sight from the camera to each `subject` the scene declares for that moment (raycast with all materials DoubleSide)
   - the subject inside the frame (NDC within ±0.95)
   - near clip: any mesh within 0.16 m of the lens
   - NEAR fill: a non-subject mesh within 0.45 m covering 3 of 5 central rays, i.e. a blurry blob filling the frame
   - every IK solve that could not reach

   Iterate until the only entries left are intentional, such as the fly-through into the hatch or porthole under a flash.
   - **contact (from episode 9):** body points inside any solid (SINK), below the rendered ground, or floating (FLOAT). Zero allowed, on all frames.

2. Contact sheets of the whole timeline at 2 fps (`sheet.py`), checked by eye: framing, readable action on every caption, no blank or washed-out frames, crowds that read as crowds, characters actually touching what they hold. Re-sample at a different frame offset (`1-1799:3`) to catch what the first pass skipped.
3. Only then render all frames, encode, and spot-check the final MP4.

**Voice: natural, error-free, emotional (required, v2).** Viewers complained that the old voices were "so deep" and had errors in words, emotion and spacing. `voice.py` (v2) plus `voice_qa.py` fix this. Never skip them.
- **Casting.**
  - **Narrator: Storyteller E** (the high-energy, steady house voice; see `videos/_voice/storyteller-e/`) is the default. Its lines keep the voice key `storyteller_c` in `lines.src.json`. The calm Kokoro blend described next is only a fallback, used if Chatterbox can't run.
  - **Fallback narrator, `storyteller_c` on Kokoro:** smooth, calm, confident, warm and slightly deep (~125–135 Hz), in the faceless-YouTube style. It runs at speed 1.08 because the blend reads slowly.
  - Alternatives: `am_fenrir` (brighter, ~150 Hz) or another **blended storyteller** voice. These are original mixes of Kokoro voices, not a clone of anyone's voice.
    - The other presets in `BLENDS` in `voice.py` are `storyteller_d` (lively, a little gravel) and `storyteller_b` (steady documentary read).
    - An inline mix also works: `"am_fenrir:0.5+am_michael:0.5"`.
    - Never clone a real person's voice, or a commercial TTS voice built from one.
  - Male characters `am_liam` (~135 Hz, very expressive), `bm_george` or `bm_fable` (British).
  - Female characters `af_heart`.
  - **Never `am_onyx`**: it sits at about 95 Hz, the "so deep" voice. Avoid `bm_lewis` and `am_michael` for leads too: they are deep or flat.
- **Natural speed.** Speed is about 1.0–1.06. Never push past 1.1, because Kokoro slurs. Pace comes from a tight script, not from a sped-up voice.
- **Emotion per line** in `lines.src.json`: `["am_liam", "No, no, no, no, no!", {"mood": "panic"}]`.
  - Each mood sets speed, loudness and a pitch lift of at most 1 semitone.
  - The moods are `neutral excited angry shocked panic deadpan sly sad whisper proud laugh`.
  - Every character line gets a mood, and so do the narrator's hook, twist and payoff lines.
- **Exact spacing.** Each phrase is voiced separately and joined with designed silences:
  - `...` gives about 0.35 s, the dramatic beat;
  - `.`, `!` and `?` give about 0.23 s;
  - `:` gives about 0.18 s;
  - a comma stays inside its phrase.
  So write `...` exactly where the beat should land.
- **Words are checked by ear.** Every phrase and every whole line is transcribed with faster-whisper and compared with the script.
  - A line with a wrong, missing or extra word is re-voiced, up to 5 tries.
  - `voice.py` exits with code 1 if a line still fails. Then rewrite the line, or respell it for the TTS only with `{"say": "..."}`.
- **Write for the TTS.** Kokoro mangles a few patterns:
  - one-word phrases ("Bats?", "Ha!") → "What, bats?", "Oh, please! Go on, prove it!";
  - interjections ("Ha!", "Hah!", "Pfft");
  - a sentence starting "And …" right after a full stop, which comes out as "in …" (join it with a comma instead);
  - `?!`, which `voice.py` voices as `!` automatically (the question is carried by the mood);
  - long chains of possessives.
  Every phrase needs 3 or more words.
- **Gate.** `python3 voice_qa.py` must print `all lines OK` before anything is rendered. It checks:
  - WORDS
  - PAUSE (too long)
  - RUSH (no break at a stop)
  - PITCH (under 100 Hz is too deep)
  - FLAT (pitch range under 3.5 semitones)
  - PACE (2.2–4.4 w/s)
- **Captions on the real word.** `lines.json` stores each line's spoken word times (`words`), and `main.js` uses them for the captions when they line up word for word.
- **Soft endings intact.** The silence trim is relative (0.4 % of peak) with 40/70 ms padding. A hard trim cut the hiss of "s" and "t" and turned "bats" into "but".

**Mix.**
- Never low-pass the voice; that is the "radio" sound.
- RMS-level every line, use a gentle voice compressor and a clean limiter at −2 dBFS (no saturation), and target −16 LUFS.
- Keep the highs soft: soft piano music only (see **Music: soft piano, never harsh** above), pitched-down quiet squeaks, low whooshes, music low-passed at about 4.5 kHz and ducked 70 % under the voice, SFX bus low-passed at about 5 kHz.
- To change only the sound, remux onto the existing video (`-c:v copy`) and fit the new takes to the old caption timings.

**Encode.** `ffmpeg -framerate 30 -i f%04d.jpg -i mix.wav -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k -shortest out.mp4`

## Glitch-free, explained, human (standing rules from 16 Dec 2026)
After the everyone-gone v1 review the user asked for: no glitchy frames or transitions, no dead space, an animation for every explanation ("pumping water, boiling water and what happens inside the reactors"), and smooth, non-robotic character motion. Full details: kit house rules §10.
- **Explainer cutaways:** every "how it works" line gets a 4–8 s animated cross-section diagram (white-flash in and out) with flowing particles, moving parts and word-timed callout tags kept out of the caption band. See `videos/everyone-gone/build/lib/eg/explain.js`.
- **Smooth host:** the host's pose is blended over time (arms with staggered joints and follow-through, faces, body turns, eyes then head). Talk and walk stay on t.
- **Camera:** keys never mutated (copies), a glide-out past the last key, real 3D whips with 12 blur sub-frames, white/dark joins fully covering two frames, and sub-frames never crossing a join.
- **Frame QA:** run `kit/antigravity/tools/frame_qa.py` on every full render, in order, before encoding. Zero flags.
- **Long renders in a cloud session must keep the session busy.** The container is reclaimed soon after nothing in the session is running (renders died three times on 16 Dec 2026). Start the render detached (`setsid nohup … & disown`), keep a background watcher running for the whole render and re-arm it before its 2-hour limit; after any restart, render only the missing frames.
- **No flickering visuals.** No per-frame random noise, tape bands, scanlines or strobing; effects change smoothly; flashes at most 3 a second, eased. `frame_qa.py` flags flicker, and zero is allowed.
- **Check before you build** (house rules §11): every line's visual is pointed at on the storyboard; overlays last as long as their effect; the host always acts; voice joins are diffed against the script; sound groups are measured; platform limits are checked before delivery; no extras (Shorts) unless asked; scripts are tested on a tiny input first.

## Final self-check before delivering

- [ ] The hero "you" is the host character (`PRESETS.host`, from episode 4). Characters are 3D look-alikes (real people match their reference photos) that breathe, blink, emote on every line and look at the camera on "you"; the worlds are vibrant and high-detail
- [ ] Camera is butter smooth with motion blur on every frame (4–6 sub-frames, 180° shutter); there are no jerks, overshoots or ghosting
- [ ] An open loop every 5–8 s; no line just delivers information without raising the next question
- [ ] Zero hard cuts; every seam hidden inside a camera move
- [ ] Camera never fully stops; speed varies with story energy
- [ ] Hook in the first second: a weird visible action plus a paradox line, with the voice and caption starting at 0.0 s
- [ ] `voice_qa.py` prints `all lines OK`: no deep voice (`am_onyx` banned), every word heard right, real pauses on "...", no rushed stops, and a mood on every character line
- [ ] `retention_check.py` all OK: at least 3.0 words/s, at least 75 % voice coverage, no gap over 0.6 s, tail at most 0.3 s
- [ ] Loop ending: the last line runs into the first, the camera returns to frame 0's framing, and there is no fade or outro
- [ ] Real, accurate science/history explained at 40–55s via a dive-in visual
- [ ] Rival destroyed, hero deadpan at the end
- [ ] Captions 1–2 words, white + black stroke, lower third, synced
- [ ] 9:16, 60–65s, 30fps, ~160–170 spoken words, natural voice (never stretched or pitch-shifted), soft piano music (no guitar, no square/saw synths, no hats)
- [ ] Original story/characters — not a copy of any specific existing video
- [ ] `publish.md` written: researched keywords, 3 titles, description, tags, hashtags, pinned comment, cover frame, TikTok/Reels captions
- [ ] (3D builds) `check` is clean: no occluded/off-frame subjects, no lens clipping, no unreachable IK — feet planted, hands on what they hold, nothing floating
- [ ] (3D builds) Jumps, falls and thrown props follow ballistic arcs; floating objects ride the waves; SFX land on the physical events
- [ ] (3D builds) Contact sheets reviewed for the whole timeline; every caption has readable matching action on screen

**Standing user choice (15 Dec 2026): the CGI look (option 3) for long videos.** The user asked "Can u use cgi?" and chose our own engine pushed toward CGI rather than film path tracing (not possible here: no GPU) or paid AI clips:
- **Photo materials:** CC0 from Poly Haven, preloaded by `lib/ph.js` (`preloadPH()` before the world is built; `phMat(name, rep)`). Sources are listed in `assets/ph/SOURCES.md`. Fetch them with curl and a browser user agent (the API refuses Python's).
- **Sky:** a real HDR sky photo for day shots, used as both background and lighting, with the sun direction taken from the photo. A "puresky" photo's lower half is a dark mirror, so don't use it where the camera sees the horizon from above (above the clouds); there, paint a deep blue gradient dome (`ownSky`) and a textured cloud floor with mirrored tiling.
- **Contact shadows:** GTAO is on.
- **Cost:** about 1.3× the render time.

## Ultra-realistic pictures, and the whole graphics card (standing rule from 24 Dec 2026)

The creator said: "ready to render in full qulity and use the full potential of the gpu now on for fast render. And
graphics need to be ultra realistic quility now on."

- **The film renderer** (`videos/dolphin-scam/build/lib/film.js` with its `main.js` and `render.js`) is the engine for
  every new episode. One frame = 32 passes added up on the card: true depth of field, soft sun shadows, clean edges
  and motion blur together. Never change the number of passes inside one video. It needs no `motion.json`.
- **Ultra-realistic world:** photo-scanned materials, skies and props (Poly Haven, CC0, listed in `SOURCES.md`), real
  water, light from the photographed sky. The host stays our approved 3D animated character, never a deepfake.
- **Full renders run on the Colab card** (`studio/colab/render.ipynb`). It tries 2, 3 and 4 pages at once on the first
  frames, uses the fastest for the rest in one run, and prints how busy the card is. Here we only draw stills and checks.
- **Look at full size** before the full render: every close-up of hands, arms, face and anything held. The contact
  check cannot see a finger through a sheet of paper. A page is held by a pinch: fingers flat behind, thumb in front.
- **Seated host:** set the hip height before the arms and eyes are solved, or hands land 39 cm too low.
- An offset is not a direction: `transformDirection` makes every vector one metre long.
