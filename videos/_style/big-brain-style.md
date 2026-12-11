# "Big-Brain What If?": the series style from episode 8

**The one-line pitch:** you have a "genius" plan. The world shows, one second at a time, exactly what physically happens. Science proves you half right and very wrong. A true twist, then your catchphrase loops straight back into the plan.

The creator asked for this on 9 Dec 2026: *"analysis semi genius on youtube and zack d films. Dont copy there visual style. But understand there storytelling styls and combined them to new style and lets use it. And copy zack d films animation style without changing our visual style."*

**The creator's choices:**
- **Cuts:** fast, but **no hard cuts**.
- **The host:** you play a **confident, half-right "big brain"**.
- **The voice:** the creator's own voice, as that character, **in the first person**.
- **Length:** **40–50 s**.

**What stays the same:**
- the "What if?" lane;
- the 3D look-alike host (**look unchanged**);
- high-detail 3D worlds, **realistic from episode 9** (the creator's request; see `lib/real.js`);
- word-by-word captions;
- the loop;
- true facts;
- the staged approval.

## 1. What we learned

The sources: vidIQ was out of credits, and YouTube/TikTok pages don't open in the fetch tool. This section comes from the channels' public pages, their own site copy and third-party write-ups, not from frame-by-frame viewing. **Before you copy any number about these channels, re-check it.**

### Semigenius (@semigeniuss): storytelling
- **Their pitch:** "an animated series about the smartest man alive" (the joke is that he isn't). There's one recurring character, with a "half-lit" bulb over his head.
- **The format:** an everyday question, answered with his confident, absurd "genius" logic. Titles:
  - "Why does the dryer shrink your clothes?"
  - "How to never be late for work"
  - "Where do dads go when they go out for milk?"
  - "What happens if you never drink again?"
- **The voice:** deadpan, self-assured, first person.
- **The ending:** every reel ends on the same catchphrase line. It's a ritual the audience waits for.
- **The lesson for us:** a character with a **point of view** is funnier than a neutral narrator. Confidence plus wrongness is the joke, and a ritual ending builds a habit.

### Zack D. Films: storytelling and motion
- **The first second is "a contract":** the action is already under way while the question is stated. No intro.
- **Something new about every second,** and every change adds information.
- **Every sentence earns its place:** it raises a question, shows a consequence, or moves the story on.
- **It ends the moment the question is answered.**
- **Weighted, game-like 3D motion,** zoom-ins, screen shakes and real-feeling sound effects.
- **Science is shown, not told:** cross-sections, inside-the-body shots, slow motion.
- **Packaging:** short titles, often with one emoji.
- **The lesson for us:** a **cause → visible effect** chain, at a fast pace, with the science made visible.

### Don't copy
Take the *ideas* (structure, rhythm, a character with a point of view); never the *expression*.
- **Nothing from Semigenius:** no character design, no bulb-head, no catchphrase, no scripts.
- **Nothing from Zack D. Films:** no scripts, no "This is what happens..." house phrasing used as a signature, no hyper-real look, no thumbnail style.
- **Our look stays ours:** the stylised 3D host, realistic worlds (from episode 9), yellow and white captions, and navy, white and yellow branding.
- **Characters never sink into anything** (from episode 9): seats are sized to the host, feet stand on the rendered ground, and the contact test in `render.js check` stays at 0 on every frame.

## 2. The beat sheet (40–50 s)

| Time | Beat | Rules |
|---|---|---|
| 0–2 s | **Cold open, mid-action** | You're already doing the plan and say it with total confidence, ending on a one-word brag ("...Genius."). The title is on frame 1 and the camera is already moving. This is the most energetic line. |
| 2–6 s | **Your genius logic** | 1–2 lines of confident reasoning that is *half true*, shown as 2–3 quick visuals. |
| 6–36 s | **The consequence chain** | Each line is one cause and its visible effect. Something new on screen every 1–1.5 s. Show the science (a cross-section, x-ray, inside view, or slow-mo on the key moment). Include 2–3 **half-right** beats: right about one thing, wrong about the next. You stay confident while the picture proves you wrong. |
| 36–44 s | **The true twist** | The real fact nobody expects. It must be true and sourced. |
| 44–50 s | **Catchphrase and loop** | You shrug the disaster off with our catchphrase. Your last words run straight into the first line, and the last frame is frame 1. A comment prompt pill (drawn in the render) appears during the last line. |

## 2b. Funnier (the creator's standing note, 11 Dec 2026: "make videos funnier, choose funnier topics")

- **Pick topics for the laugh first, the fact second.** The best ones are a silly everyday plan ("I'm replacing my alarm clock with a rooster"), animals behaving badly, harmless gross-out (poop, snot, sneezes; family-friendly), and slapstick you can see without sound. A good topic makes people smile at the title alone. Skip topics that are mostly engineering or numbers.
- **A joke every ~4 s,** not just 3 per video. At least 8 in a 45 s script, mixing:
  - the confident claim the picture instantly contradicts;
  - deadpan understatement after a disaster ("My house noticed.");
  - escalation (each problem bigger than the last);
  - a comic co-star with a face (an animal or object) reacting to you;
  - a running gag that pays off in the last 5 s;
  - a visual punchline just before "Still genius."
- **Slapstick beats:** at least 2 big physical gags (you get knocked over, chased, splatted, stuck), always harmless and cartoon.
- **Timing:** leave a beat of silence before each punchline, and let the co-star's reaction land on it.
- **Sound for comedy (still within the sound rules):** timed SFX on every gag (thuds, boings made from soft low tones, squeaks, a sad tiny "toot"), never louder than the voice.
- **Still true:** the twist stays a real, sourced fact. Funnier never means made-up.

## 3. Writing rules (Stage 1)
- **First person, present tense.** You *are* the character: "I", "my". No narrator.
- **Short lines:** 9 words or fewer. One idea per line, one visual per line.
- **At least 3 smart jokes:** deadpan understatement, a true fact landed like a punchline, and the confident claim the picture contradicts. Follow the "Humour" rules in the skill.
- **Half right, never fully stupid.** The science part is smart; the plan is the funny part. The viewer should leave knowing a real fact.
- **Facts:**
  - **Numbers:** every number is true and sourced in `script.md`.
  - **"Genius" claims:** a half-wrong claim gets its real number in the on-screen tag.
  - **Cartoon:** speculation and cartoon exaggeration are labelled in `script.md` and `camera-path.md`.
- **Family-friendly.** No swearing.
- **The catchphrase: "Still genius."** (the creator's pick, 9 Dec 2026). It's said in every episode, just before the loop line, deadpan and smug, whatever disaster just happened.

## 4. Motion rules (Stage 3): Zack's feel in our look, no hard cuts

- **Pace:**
  - Something changes on screen every 1–1.5 s: a camera move, a new object, a tag, a cutaway.
  - Write the beats as `BEATS = [[t, 'what changes'], ...]` in `world.js`.
  - `kit/antigravity/tools/pace_check.py` flags any gap over 1.5 s.
- **Snap moves instead of cuts:**
  - **Whip-pan:** 6–8 frames of heavy directional motion blur. Join kind `whip` (beside `white` and `dark`): the camera may jump to a new place inside the smear, so it moves as fast as a cut but is never a hard cut.
  - **Snap zoom:** 10–15 frames with overshoot, on key words. Reuse the HITS / `punch` pattern, stronger.
- **Slow-mo and speed ramps:**
  - The world runs on its own clock, so voice and captions stay on real time.
  - On the key moment, the world drops to 0.2–0.3× for about 1 s, then snaps back.
  - Mark these as `SLOWMO = [[t0, t1, speed], ...]` in `world.js`.
- **Inside views:**
  - x-ray, cross-section, and "inside the body or object" shots;
  - enter them with a snap zoom into a white flash, like the episode 6 blood vessel, but faster;
  - labels appear in-world at the moment each thing is shown.
- **Weighted motion:**
  - anticipation, then action, then follow-through on your gestures;
  - squash-and-stretch on objects at impacts;
  - gravity arcs and bounces;
  - impact frames: a 2-frame flash plus shake.
- **Acting:**
  - Your face stays deadpan-confident most of the time, with one big reaction at the twist.
  - Hands touch what they hold, and feet are planted (the existing rules).
- **Sound:** every impact and motion gets a real-feeling sound effect. The existing mix rules still apply:
  - soft felt piano only, ducked under the voice;
  - sound effects low-passed at about 5 kHz;
  - −16 LUFS;
  - true peak no higher than −2 dBFS.

## 5. Worked example (the pilot topic, backlog #1)
*"How many ants would it take to carry you?"*, told as a Big-Brain plan. The full script, facts and sources are in `videos/ant-taxi/script.md`.

> "I'm getting ants to carry me to work. Genius."
> "Ants lift fifty times their weight. Simple maths."
> → the chain: hundreds of thousands to millions of ants, all pulling in different directions, straight to their nest...
> → the twist: there are about 2.5 million ants for every human on Earth. Mine already exist.
> → the catchphrase and loop back to "I'm getting ants to carry me to work."
