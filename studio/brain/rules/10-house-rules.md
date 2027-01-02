# House rules: the creator's standing orders (non-negotiable)

Each rule has the creator's own words in quotes. They were said after something went wrong, so breaking one repeats a mistake the creator already complained about. Newest rules win when two conflict.

## 1. Channel lane: "What if?" (episodes 1–15), then "They Laughed" true stories (from episode 16, the creator's switch)
- "Lets lock in to wht if." Every new video is a "What if?" episode unless the creator explicitly asks for something else.
- "Without harming the animation style." The look below stays the same from episode to episode. Fixes go to the hook, the voice and engagement, never the look.
- The series bible and the backlog are in `videos/WHAT-IF.md`. Update its episode table at every stage.

## 2. The main character is the creator
- "For future videos. Make a 3d character of me and make me the main character in current style."
- From episode 4 on, the hero who plays "you" is `PRESETS.host` in `lib/human.js`. In `world.js`, set `PRESETS.you = PRESETS.host` or call `makeHuman('host', …)`.
- The look:
  - warm brown skin and dark brown eyes;
  - black hair swept up with volume;
  - a short trimmed beard joined by sideburns, and a thin moustache;
  - large clear crystal glasses;
  - a black short-sleeved polo, jeans and white trainers.
- The look tests are in `videos/host-character/`. Never change the host's look without showing the creator a new look test first.
- Episodes 1–3 keep the old made-up homeowner in the blue tee. Never re-render them.
- The creator's reference photo never goes into the repo and never goes to any outside service.
- **The persona, from episode 8:**
  - **The creator's request:** "analysis semi genius... and zack d films... combined them to new style" and, when asked, chose the "Confident, half-right" host.
  - **The character:** the host is a confident, half-right "big brain" with a genius plan in every episode.
  - **Look and voice:** only the *personality* changed; the look is unchanged. The creator's voice speaks in the first person as the character.
  - **Never:** fully stupid, mean, or swearing.
  - **The full guide:** `videos/_style/big-brain-style.md`.

## 3. Staged approval
- "Can we stage up the creation process so i can check and accept step by step. Like first the scripts, then the voice overs then story board, then the video?"
- The stages:
  1. **Script**, then STOP.
  2. **Voice**: the creator records it. Cut and clean it, then STOP.
  3. **Storyboard**: rendered stills plus `camera-path.md`, then STOP.
  4. **Video**: the MP4, the thumbnail and `publish.md`, then STOP.
- Track the stages in `videos/<slug>/STAGES.md`.
- Changes are re-delivered at the same stage. A change to an approved stage reopens only what depends on it.

## 4. Voice (the most-violated area; read all of it)
- "Dont synthesis the voiceover again i will provide it." **Never use TTS:** no Kokoro, Piper, Chatterbox, ElevenLabs API calls or any other engine.
- At Stage 1/2, give the creator a **copy-paste voice script** in two versions:
  - plain, with numbers written as words, "!" for punch, "?!" on the hook and "..." for beats;
  - with **Eleven v3 audio tags**, such as `<excited>`, `<gasps>`, `<whispers>`, `<laughs>` or `<dramatic pause>`. **Always write the tags in angle brackets `<...>`, never square brackets `[...]`** (the creator's rule).
  Then wait for their audio file.
- "Its sounds like robotic. Fix tht and do not tht mistake again ever." **Never time-stretch, speed up, slow down or pitch-shift the voice.**
  - **Only exception: when the creator asks for it.** For episode 9 they asked: "Can u fast wisper and match the video for it. So its het enrgetic. Do not re remder the whole video". `build/speedup.py` sped the **whole finished video** up 1.2× from the rendered frames, so the picture, captions, music and voice all moved together with no re-render; the pitch and formants were kept, and the loop seam stayed clean. Never do this without being asked. For future episodes, ask the creator to record faster in ElevenLabs instead.
  - **Episode 8, also at the creator's request** ("Keep a consistent speed. Edit line by line"): `split_voice.py` brings each line to one speaking rate (5.0 syllables a second of speech) with a pitch- and formant-preserving stretch, limited to ×0.85–×1.35 per line. Never shift the pitch.
  - Banned: `atempo`, rubberband, resampling to change speed, and pitch correction.
  - Allowed: cutting silence (never speech), trimming, one gain per line, a −1 dBFS safety limiter, and 6–10 ms fades at splices.
- "Edit as u want. Like cuts. We need to get more engagement." You may tighten the pauses and drop a whole weak line (as `n7` was dropped in episode 3). Say what you cut and why.
- "Voice over is lack of reactions, emotions, and not energetic. Fix tht start is not energetic. Do not make this mistake ever again."
  - Measure every line with `tools/energy.py`. The opening line must be the punchiest.
  - If a line is flat, tell the creator which one, with the numbers, and suggest how to re-record it (which tag to add, which word to hit). Don't silently ship it.
- "Character voices are soooo deep." No deep, booming delivery. If a take sounds deep or flat, flag it.
- Never clone a real person's voice or a commercial voice, even when asked ("Copy zackdfilms voice", "replicate Adam" were both declined).

## 5. Look and camera
- "Make it 3d animations with more detail." "Create characters in 3d too and mostly same as the real person we describe and use vibrant high detailed backgrounds."
  - Characters are stylised 3D people (`lib/human.js`) that look like who they play.
  - Worlds are vibrant and dense: golden or blue-hour light, saturated pastels, props everywhere, leafy trees, a gradient sky with clouds, and a colour grade with a soft vignette.
- **From episode 9 (9 Dec 2026), the world is REALISTIC** (the creator: "Update visual quality of the world to realistic"):
  - use `lib/real.js`: physically lit sky with image-based lighting, terrain with normal and roughness maps, instanced grass, rain and fog, PBR metal, rubber and glass;
  - finish with AgX tone mapping, ambient occlusion (GTAO), depth of field, bloom only on truly hot things, film grain and a slight chromatic fringe;
  - no saturated pastels or toy colours; muted, natural palettes lit by the scene's real light;
  - the host keeps their look (a look test comes first for any change).
- **Faces must react** (the creator: "fix characters facial reactions"): every line gets a clear expression from the Big-Brain set in `EXPR` (`smug`, `deadpan`, `excited`, `ohno`, `nervous`, `sheepish`, `proudChin`), with one-brow raises, an "O" mouth, a teeth grimace and cheek raises. Hold each 0.4 s or more and ease over 3–5 frames.
- **No prop in hand by default** (the creator: "Dont hold the cup always"): the host holds the mug, or anything else, only when the script's line needs it, and puts it down after.
- **Characters never sink into objects** (the creator: "The man sinked in to the sofa... dont do that mistake ever again. Characters dont ever sink to objects"):
  - no body part inside a seat, prop, wall or the ground, and no floating unless the character is jumping;
  - furniture is sized to the character's measured body;
  - feet stand on the rendered ground mesh;
  - the contact test in `render.js check` must show 0 problem frames on all frames before any storyboard or render is shown.
- "There should not be any hard cuts... Whole video has the smooth flow and use camera movements as the transitions. And dynamic camera movements."
  - The video is one continuous camera.
  - A scene change happens inside a white flash or a dark dip (0.2–0.3 s) while the camera keeps moving, or inside a frame-filling object.
- "Butter smooth camera movements with motion blur."
  - Motion blur is on every frame.
  - Keys are eased; the camera never stops dead and never jerks.
  - Shake lands on impacts.
- **From episode 8: "copy zack d films animation style without changing our visual style", but "Fast but no cuts".**
  - Something changes on screen every 1–1.5 s (`BEATS` in `world.js`; `tools/pace_check.py` flags gaps over 1.5 s).
  - **Speed without cuts:**
    - whip-pans (join kind `whip`, a 6–8-frame blur smear, still not a hard cut);
    - snap zooms with overshoot;
    - slow-mo on the key moment (`SLOWMO`; the world clock is separate from the voice clock).
  - **The science, shown:** x-ray and cross-section inside views.
  - **Weighted motion:** anticipation and follow-through, squash-and-stretch, impact frames.
  - **The look stays ours.** Never copy Zack D. Films' hyper-real look, or anything from Semigenius' design.
- "We need more dynamic energetic camera movement and camera needs to capture everything important perfectly."
  - Every important object has a focus check (`fc(...)` in `world.js`) for its time window.
  - The checker must report 0 problem frames.
- "Characters interactions are glitchy... its just floating... physics works fine."
  - Feet are planted.
  - Hands touch what they hold.
  - Falls and throws follow real arcs.
  - Use the arm on the correct side of the body.
- "They dont have fingers... Give them fingers." Hands always have fingers.
- "Why we can only see the sides of the character. Why there isnt a front view, back views?" Characters turn properly in 3D and face the camera on "you" lines.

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

## 6. Hooks and retention
- **The storytelling from episode 16, "They Laughed" (it replaces Big-Brain; the creator: "replace our storytelling style with it"):**
  1. Weird action: one plain 9–14-word hook, reason hidden, no date; frame 1 shows it.
  2. The laugh: our host is the loudest mocker (quoted line); the hero, a real person drawn as a generic cartoon figure, stays calm.
  3. "You see,": the trick explained once, early, through an everyday thing.
  4. "Nothing happens" three times (each true); the host gets cockier.
  5. Clue, then payoff, shown, not explained, landing on the host.
  6. The last line with no moral, then the spoken A-or-B question.
  - 56–65 s, about 170–200 words, third person, past tense, the creator's voice as storyteller. True, little-known stories only; never one other channels made famous. The look never changes. Full guide: `videos/_style/laughed-at-style.md`.
- **Retired (episodes 8–15):**
- **The beat sheet from episode 8 (33–38 s from episode 15), "Big-Brain What If?":**
  1. Cold open mid-action, with your confident plan ("...Genius.").
  2. Your half-true logic.
  3. The consequence chain: cause and visible effect, 2–3 half-right beats.
  4. The true twist.
  5. The catchphrase **"Still genius."** (the creator picked it: "A"), then the loop.
  - Lines are first person, present tense, 9 words or fewer. The full guide is in `videos/_style/big-brain-style.md`.
- "Find strong hooks... they must be in full of curiosity like wht gonna happen next."
- "We need more stay to watch rate and average view percentage."
- Frame 1:
  - the shocking answer said to "you";
  - the title card ("WHAT IF …?") visible at the top;
  - the camera already moving;
  - the voice starting at 0.0 s.
- After that:
  - a new "wait, what?" number every 4–5 s, each with an on-screen tag;
  - a curiosity question around 5–8 s ("But you're standing still... right?");
  - a true twist at about 70 %.
- No dead air: no gap over 0.6 s, and voice covering at least 75 % of the runtime.
- The ending loops. The last line runs into the first, the last frame equals frame 1, and there's no fade, outro or "subscribe" card.
- A comment prompt pill ("WHAT SHOULD WE TRY NEXT? 👇") is drawn in the render during the last line and gone before the loop point.
- "Can u make these videos more funney. Like semi genius." Every episode is funny in a clever way: the joke lands because the fact is true.
  - **The script:** at least 3 smart jokes, about one every 12–15 s:
    - deadpan understatement;
    - a true fact landed like a punchline;
    - one real twist.
  - **The host:** confident and a little clueless; the science is the smart part.
  - **Visual gags that never need a re-record:**
    - objects with faces that react to the science;
    - the host reacting physically;
    - one running gag that stays on screen;
    - generic funny print on props;
    - a frame-1 Easter egg that pays off on the loop.
  - **Limits:** at most one gag per beat. Gags never change a number. List them in `camera-path.md` under "Comedy pass".
  - **Funnier topics first (from episode 15):** choose topics for the laugh. The plan is a silly, lazy everyday shortcut said with total confidence; the consequence is a visual punchline; relatable settings (bedroom, kitchen, classroom) and comic characters (pets, babies, smug animals) beat epic ones; aim for 5+ jokes per script. Family-friendly, never mean.
  - **Growth rules (from episode 15):** 33–38 s; the funniest image on frame 1 plus a hidden Easter egg; the twist in the last ~10 s; end on the biggest laugh, then the catchphrase and loop; an A-or-B comment question, spoken as the very last line after the catchphrase and worded so frame 1 answers it on the loop (pinned too); no like or subscribe cards; an upload checklist at the end of `publish.md`. Full list: the skill's "Growth rules".
  - **No title text on frame 1 (from episode 14).** **Story format test (from episode 16):** a true "they laughed at him, he was right" story, our host as the one laughing, up to about 60 s; the visual style never changes. Full text: the skill's "Story format".
  - **Where to look:** the full guide is in the skill's "Humour" section, and episode 7 (`mariana-trench`) is the worked example.

## 7. Music and sound
- "The sounds are too noisy. And hurting ears." "I dont like this guitar background music... like a piano... so it dont disturb ears... Remember to not make this mistake ever again."
- Music is a **soft felt piano only**. A warm pad and a deep soft kick are allowed.
  - Never: guitar, plucked strings, banjo, square or saw leads, chiptune, snares, hats or claps.
  - Chimes and dings sit an octave lower.
- Mix levels:
  - music low-passed at about 4.5 kHz and ducked 70 % under the voice;
  - SFX bus low-passed at about 5 kHz;
  - never low-pass the voice, because that's the "radio" sound the creator complained about.
- Loudness:
  - −16 LUFS integrated, and true peak ≤ −2 dBFS, measured on the **final MP4** (AAC adds peak);
  - `tools/make_video.py` checks and corrects this.
- A sound-only fix is a remux (`-map 0:v -map 1:a -c:v copy`), never a re-render. "Do not render the whole video again. Just the sound."

## 8. Facts, originality and safety
- Every number and claim must be true. Check them at the script stage and list the sources in `script.md`.
  - Label speculation ("if", "imagine", "rumoured").
  - The "what if" premise itself is labelled as hypothetical in the description.
- Never invent quotes for real people. Never make claims about their private lives.
- No logos, brand colours, flags or trademarked designs. Never name or recreate a specific film or show's characters or look (for example the balloon house is never "Up").
- "Make it on our own style. Dont copy the reference." Take the idea of a reference video, never its lines, title wording, look or music.

## 9. Delivery
- "Gimme high SEO publish details for every video after generation." After every video, write `videos/<slug>/publish.md` and **paste all of it into the chat**. See `/publish-pack`.
- Every episode also gets a thumbnail in the house style: a clean 3D still, a two-line bold headline and a red pill. `build/make_thumbnail.py`.
- "See my channel looks ugly." The channel grid shows the covers side by side with no gap.
  - Build every thumbnail with the series template `videos/_thumbs/whatif_thumb.py`, called from `build/make_thumbnail.py`. It gives:
    - two headline lines of the same size, inside the middle 82 % of the width, starting at y = 150;
    - the pill and arrow inside x 9–91 % and y 640–1560 (it asserts this);
    - nothing important below y = 1600, where YouTube draws "views";
    - a `thumbnail_grid.jpg` preview to look at.
  - Use a clean, close, dramatic still (`CLEAN=1`, `window.__noTags`) where the subject is big and the curiosity is obvious.
  - Never use a random mid-video frame as the cover.
  - Branding is plain and flat (`videos/_brand/`): navy, white and yellow, with a "?" in viewfinder corners. It never uses the 3D world or the characters.
- "Do not rerender the balloon video." Never re-render or re-encode a delivered video to retrofit a fix. Fixes go into the next episode.
- Keep each MP4 under about 60 MB (so it stays well under GitHub's 100 MB limit).
- No paid generation services without the creator's OK and a quoted price. ("Dont use higgsfield. Create by ur self." "Build it yourself.")

**Standing user choice (15 Dec 2026): the CGI look (option 3) for long videos.** The user asked "Can u use cgi?" and chose our own engine pushed toward CGI rather than film path tracing (not possible here: no GPU) or paid AI clips:
- **Photo materials:** CC0 from Poly Haven, preloaded by `lib/ph.js` (`preloadPH()` before the world is built; `phMat(name, rep)`). Sources are listed in `assets/ph/SOURCES.md`. Fetch them with curl and a browser user agent (the API refuses Python's).
- **Sky:** a real HDR sky photo for day shots, used as both background and lighting, with the sun direction taken from the photo. A "puresky" photo's lower half is a dark mirror, so don't use it where the camera sees the horizon from above (above the clouds); there, paint a deep blue gradient dome (`ownSky`) and a textured cloud floor with mirrored tiling.
- **Contact shadows:** GTAO is on.
- **Cost:** about 1.3× the render time.

## 10. Glitch-free, explained, human (standing rules from 16 Dec 2026, after the everyone-gone v1 review)
The user saw glitchy frames, glitchy transitions and "dead space" in v1, and asked: "when explain something do animations for them too like an example... pumping water, boiling water and what happens inside the reactors... and characters animations should be smooth, not robotic."
- **Explain with an animation, every time.** When the voice explains how something works (pumps, boiling, a reactor, ice cracking a road, an orbit decaying, wood rotting, a coating forming), cut through a white flash to a clean animated cutaway diagram: a cross-section on a dark studio backdrop, things flowing and moving (particles along pipes, a spinning turbine, rising bubbles, a dropping level), and short yellow-bordered callout tags timed to the words. The cutaway is 4–8 s, then the story continues. Diagrams live in `lib/eg/explain.js` (one `{g, update(t, s)}` per diagram, laid out at `DX` offsets in set `W`). Callout tags never enter the caption band (below 0.66 H), never sit under a fact pill and never overlap each other (the overlay lays them out).
- **The host moves like a person, never a robot.** The pose function is sampled around t and blended: arm poses, the face, body turns and eye targets ease in and out (about 0.3 s); the elbow trails the shoulder by 0.08 s and the hand by 0.13 s (follow-through) with a small overshoot; the eyes move first and the head follows them. Talk, walk and the step phase stay exactly on t. Never write a pose that switches in one frame.
- **Camera keys are never mutated.** Interpolation returns copies. Past a shot's last key, the camera glides out on its end velocity (decaying), never a dead stop and never a runaway. Every shot's keys should cover the shot.
- **Real whips.** A whip join is a real 3D camera swing (accelerate away from the outgoing shot, arrive from the opposite side) with 12 motion-blur sub-frames, never a striped 2D smear of copies. A white or dark join fully covers at least two frames, so the change of place is never seen through the flash. Motion-blur sub-frames never cross a join.
- **Check every frame, in order (`tools/frame_qa.py`).** Spot-checking single frames missed v1's bug because it depended on render order. After every full render run `python3 frame_qa.py <frames> <shots.json>` (shots from `window.shots()`); it flags black/flat frames, jumps outside joins, hard joins and dead stretches. Zero flags before encoding, or explain each one.
- **Long renders in a cloud session must keep the session busy.** The container is reclaimed soon after nothing in the session is running (renders died three times on 16 Dec 2026). Start the render detached (`setsid nohup … & disown`), keep a background watcher running for the whole render and re-arm it before its 2-hour limit; after any restart, render only the missing frames.

## 11. Check before you build, and no flicker (standing rules from 17 Dec 2026: "Dont make these mistakes agin. And dont add flikering visuals in to video.")
- **No flickering visuals, ever.**
  - Nothing may change randomly from frame to frame: no per-frame noise, grain jumps, tape-tracking bands, scanline crawl, strobing lights or jittery glows.
  - Any noise or texture effect is smooth in time (it drifts or eases; its random values change no faster than about 4 times a second, interpolated between).
  - White or dark flashes are at most 3 per second (photosensitivity safety), and each one eases in and out; never two flashes within 0.5 s.
  - Lights that "go out" fade or step once; they never blink on and off.
  - The fast-forward effect of everyone-gone v2 used tape bands, noise and scanlines; future videos keep the time tunnel, the streaks and the counter, but **without** the tape bands, the noise and the scanlines.
  - Catch: `frame_qa.py` flags flicker (a frame much brighter or darker than both of its neighbours). Zero flicker flags allowed. A one-frame bloom pop (a tiny bright highlight flaring the glow) is repaired with `tools/deflicker.py <frames> <qa_report.json>`, then frame QA is run again.
  - A soft grey **square** that pops for one frame (seen in the moon-gone space diagrams) is a NaN or infinite pixel spreading through the bloom: the film composer (`lib/real.js`) now drops NaN/inf and caps pixels at 24 right after the render pass and again before the bloom. Re-render whole shots after such a fix, never half a shot. Give `frame_qa.py` the join kinds (6th field, from `camera-path.md`) so whips are not flagged as hard joins.
- **Before writing a shot, check that its line can be seen.** For each line, write down the exact thing the viewer must see (the flood, the pump, the falling station) and check it on the storyboard still, at phone size. If you can't point at it, the shot isn't done.
- **Every icon and overlay lasts as long as its effect,** and overlays never cover each other or the host's face. Check the frames at the start, middle and end of each effect.
- **The host always acts.** Every shot gives the host an action tied to the line (point, react, press, pick up, walk). A shot with the host standing still is a bug.
- **Voice joins are checked by ear and by text.** After cutting, transcribe the joined voice and diff it against the script: no repeated or missing words. Every cut gets a 10–20 ms fade, so nothing clicks.
- **Sound levels are measured, not guessed.** Each sound-effect group sits 8–15 dB under the voice where it plays; check the level of each group on the mix before encoding.
- **Limits are checked before delivery, not after:** YouTube tags at most 500 characters, title at most 100, description at most 5,000; repo files under 60 MB.
- **Ask before making extras.** Shorts, cut-downs and alternate versions are made only when the creator asks.
- **Tell `frame_qa.py` the join kinds** (pass the whip, white and dark joins in the shot list), so intended whips aren't flagged and a real glitch can't hide among them.
- **Test scripts on a tiny input before the real run** (one segment, one second), so a silent failure costs seconds, not an hour.


## 12. Shorts cut from long videos (standing rule from 18 Dec 2026: "add the full video on channel on the short for last 30s on the both shorts and future shorts we cut from long videos")
- Every Short cut from a long video shows a red **FULL VIDEO ON THE CHANNEL** tag for its **last 30 seconds**. It fades in over 0.4 s, sits centred in the blurred band below the picture (y ≈ 1590 in 1080×1920), and never covers the face or the captions.
- Cut with the episode's own script (`make_short*.py` in the long video's `build/`, e.g. `videos/moon-gone/build/make_short.py`). There's no re-render and no voice change. Start and end on spoken lines, and keep every join inside the long video's own flash, whip or dark dip.
- Pick the crop shot by shot so the host and the thing being explained stay in frame. Trim the long video's corner chapter badge rather than cutting it in half.
- Upload step: set the Short's "Related video" to the long video.
- Every Short also gets its own vertical cover (1080×1920, from 18 Dec 2026: "make sure to create thumbnails for the shorts too"): `tools/short_thumbnail.py` on a CLEAN still. Big white and yellow words in the top third, a red pill, the host in the middle, and nothing over the face or in the bottom 20 %. Check the `_grid.jpg` at small size.

## 13. Lessons from the first long video's analytics (18 Dec 2026)

L1 (*Every Human Disappeared*) after about 25 hours:
- 2.5K impressions, 93 % of them from Suggested;
- **1.7 % click-through** (the target is 3.5–4 %);
- **19 % average view duration** (1:36 of 8:04): most viewers left around 1:49 and never reached the best parts.

- **Thumbnails win in the Suggested sidebar, at about 168×94 px.**
  - **What goes in:** one bright focal idea, 2–3 huge words, high contrast. No mid-grey or dark scenes and no small host.
  - **Make 3 versions for every long video**, each built on a different idea (before and after, the most striking world, the host's face), for YouTube's *Test & Compare*. Check them in a grid at phone size.
- **Retention:** the first 2 minutes get the best visuals and the fastest pace.
  - Put a strong payoff before 1:30.
  - The hook promises payoffs; it never gives away the ending twist.
  - Add one quick, natural "hit Like if…" right after a strong payoff, roughly in the first third.
- **After upload:** read the retention graph (it's ready about 2 days after upload) and log the second where viewers leave in `videos/WHAT-IF.md`.

## 14. Ask who the video is for, at Stage 1 (standing rule from 20 Dec 2026: "I dont upload A/l video. Its just made for my personal use")
- **Not every episode is for the channel.** Episode 20 (`al-fail`) was made for the creator personally, and it is never uploaded.
- **So at Stage 1, with the script, ask one question: is this for the channel, or personal?** Do not assume.
- **If it is personal:** skip the SEO work. No keyword table, no title options, no tags, no hashtags, no pinned comment, no 3 test covers, no upload checklist. Deliver the MP4 and a short note on what was made. One cover is plenty if the creator wants a still.
- **Never chase a personal video for an upload**, and never ask for its retention, likes or comments. It is not part of the channel's numbers, and including it would poison the analytics the next episode is planned from.
- **Why this rule exists:** episode 20 got a full publish pack, SEO tags and 3 test covers that will never be used, and then the creator was asked twice to upload it. Both were wasted work built on an assumption that one question would have settled.

## 15. Publishing goes through Uplika only — never vidIQ (standing rule from 21 Dec 2026: "Don't use vidIQ ever. Use Applica.")
- **Uplika is the only publishing and scheduling tool.** It holds the connected YouTube and Instagram accounts (`curiousframe_studio`) and schedules both.
- **Never call a vidIQ tool again** — not for uploading, not for scheduling, not for title scoring, keyword research, analytics or thumbnails. No exceptions, and do not offer vidIQ as a fallback when Uplika is missing a feature; say what Uplika cannot do and stop there.
- **Titles and tags are written by hand** in `publish.md`, from the channel's own numbers, not from a scoring tool.
- **Analytics come from Uplika** (`get_insights`, `list_channel_posts`) or from what the creator reports.
- **Why this rule exists:** vidIQ's credits ran out and its scoring was never what drove the channel's wins; the creator asked for one publishing tool, and that tool is Uplika.

## 16. Hooks are chosen from evidence, ours and other channels' (23 Dec 2026)

Standing instruction from the creator: find the strongest hooks, study what people actually like to watch (not only
this channel), and make our videos curious and interesting.

Reread `videos/_style/hooks.md` at Stage 1 of every episode. In the script file:

1. **Check demand first:** search the idea with Uplika `search_youtube_videos` (Shorts, past year) and write down the
   range of views, including the low ones. About 1.2K is the normal result, not a sign of demand.
2. **State the four tests:** event not plan; about the viewer; they half know the answer; their mind changes. If it
   fails one, say so and offer an idea from the bank that passes.
3. **Write the first 9 seconds as shock, contradiction, open question,** readable with the sound off.
4. Aim for 35-45 s.

Hating the subject helps but is not required. One hit is not a law: log "stayed to watch" for every episode.

## 17. Same character, new story every time (23 Dec 2026)

The creator said: "Dont make every video like a template video." YouTube does not pay channels whose videos feel
interchangeable. Read `videos/_style/variety-rules.md` at Stage 1 and write in the script: the one-line story, its
shape, and the swap test against the last 3 uploads. No fixed opening, ending, tune or button. Ask the creator for one
line or opinion of their own. The host and the look stay the same (`videos/_brand/brand.md`). Never rename the channel,
or change its picture or banner, without the creator's yes.

## 18. Ultra-realistic pictures, and the whole graphics card (standing rule from 24 Dec 2026)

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

## 19. Every new video idea request runs live Uplika research for growth, likes, and comment debate (30 Dec 2026)

Standing instruction from the creator: "analyze using uplika and find out the topic to grow fatest and people like to watch people argue in comment and put like on my niach. and remenber to do this everytime i askin for new video idea. find 10 ideas."

- **Always call Uplika `search_youtube_videos` live** (`format: "shorts"`, `period: "1y"`, `order: "viewCount"`, `country: "US"`) before recommending new video ideas — never rely only on old notes in `hooks.md` when Uplika is connected.
- **Optimize for three signals together:**
  1. **Fast growth** — high views-to-subscribers ratio from small channels (beats the ~1.2K test wall).
  2. **Comment arguments** — built-in A-vs-B debate, strong habit/myth clash, or "who's right?" angle people argue about in the comments.
  3. **Likes** — satisfying reveal, relatable annoyance, or clear "pick a side / like if you agree" payoff.
- **Check the swap test** against the last 3 episodes (`videos/_style/variety-rules.md`) and avoid repeating templates.
- Report real numbers (top views, channel size / views-to-subs ratio, and debate/like angle) for every candidate — and note the daily Uplika quota spent/remaining.

## 20. Dynamic scenes, real camera energy, razor-sharp focus, and NEVER fake `render.js check` (31 Dec 2026)

From the frame-by-frame audit of Ep 28 (`sleep-sides`): the creator said "B and theres no dynamic scence and dynamic camera moves. fix tht too and remenber to do not make these mistakes again."

- **Dynamic scenes & dynamic camera moves in EVERY shot:** never leave the camera parked overhead or repeating one static angle. Every beat gets distinct framing and living motion (wide establishing sweep showing the room & props → dolly push-in → angled side profile → dramatic dive/whip into macro X-ray cutaway → orbital arc around the hero → Dutch tilt on danger beats → energetic pull-back reveal).
- **Dynamic `focus` distance every frame:** compute `focus = camera.position.distanceTo(focusTarget)` live inside `film(t, camera)` (never hard-code a guessed number!). Keep aperture crisp (`0.004–0.006`) so the host's face, glasses, hair, and hero organ/prop are always razor-sharp.
- **Top captions NEVER cover the host's face:** frame heads/eyes clearly *below* the `H * 0.18` caption band (verify visually on every single shot!).
- **Show the real room & props you build:** never crop a decorated room down to bare headboard slats and a shirt. Frame at least 2–3 storytelling props (lamp, window, nightstand, food/device, wall art, floor) visibly in establishing and reaction shots.
- **True physical acting (no statues, no half-tilts):** when the script says "roll onto your right side / flip left / gesture left, right, back," rotate the character a **real visible ~75–90°** and animate hands/arms clearly away from the lens (no giant blurry hands in front of the camera, no weird chest shadows from an overly close fill light).
- **Rich dark polo lighting:** keep `#17171b` polo looking rich charcoal-black — never blow it out grey with a hot point light parked right above the chest.
- **No raw cut tube ends or cropped hero organs in X-ray cutaways:** close/taper ends smoothly, give anatomical context (subtle translucent torso/ribcage silhouette), keep the *entire* hero organ + leaking bubbles/particles comfortably inside the safe frame, place guide outlines *outside* the surface (never intersecting inside), and place status pills cleanly outside the hero silhouette (zero overlap).
- **NEVER return empty `actors: [], subjects: [], focus: []` to bypass `render.js check`:** wire real world-space positions for caption-overlap, occlusion, framing, and clipping checks so QA actually catches errors before Colab renders.
- **Characters NEVER pass through ANY object — ZERO stripped `check()` functions (hard rule, 31 Dec 2026):** the creator said *"person is going throgh the objects. do not make tht mistake ever again."*
  - **NEVER** replace `main.js`'s real ray-parity `contact()` / `occluders()` / `bodyPoints()` detector with a stub that hard-codes `sink: []` or `clip: []`.
  - **NEVER** set `userData.noOcclude = true` on solid furniture, mattresses, pillows, blankets, headboards, walls, nightstands, or props that a character touches or lies near. Only sky domes, thin floor rugs/rings, and translucent X-ray shells may use `noOcclude`.
  - **ALWAYS** measure the character's exact rotated world-space bounding box (`Box3`) and vertex extrema when lying, sitting, or rolling — size/position pillows, mattress, blanket, and nightstand from those measured numbers with real clearance, never eyeball guesses.
  - **Gate before pushing ANY episode:** run the **real** `contact()` `render.js check` across the full timeline and confirm **`0` SINKS, `0` CLIPS, `0` POKES OUT** — AND visually inspect close-up renders of hands, fingers, head, back, hips, legs, and feet against every nearby object.

## 21. The 11 Cinematic Words — Movie-Shot Visual Quality Standard (31 Dec 2026)

Requested by the creator from `https://www.davidmedia.de/free/train`: *"update the visual qulity as this site saying."* Every new episode (from Ep 28 rebuild onward) applies these 11 Three.js techniques inside our `film.js` AgX pipeline:

1. **Procedural Modeling:** build multi-part, exact silhouettes (trim, finials, drawer pulls, crust/toppings, bezels, creases, folds) — never bare boxes/cylinders/spheres.
2. **Displacement:** real height/normal displacement on terrain, linen, pillows, plaster, and organic surfaces so light rakes across physical ridges.
3. **GPU Instancing:** `InstancedMesh` for repeated details (dust motes, foliage, stars, bubbles, droplets, embers) in single draw calls.
4. **PBR Materials:** believable `roughness`/`metalness` plus procedural 3D noise via `onBeforeCompile` (grain along beams, wear, micro-bump normals) under **AgX filmic tone mapping**.
5. **Shadow Mapping (`4096×4096`):** tightly fitted orthographic shadow frustum centred on the hero action, tuned `bias`/`normalBias` (zero acne, zero gaps), and **lower sky/ambient fill** so shadows stay deep and readable.
6. **Image-Based Lighting (`PMREMGenerator`):** bake a matching sky/room environment shader (clamp every `pow(max(x, 0.0), ...)`!) into `scene.environment`, align sun/moon light colour & direction to it, and drop flat muddy ambient lights.
7. **Slope Masking:** blend dust, wetness, frost, snow, or specular pooling using noise-broken `smoothstep(0.50, 0.72, worldNormal.y)` so horizontal tops react differently from vertical sides.
8. **Volumetric Light:** depth-softened height fog, lamp cones, and window/sun shafts modulated with moving noise and ray-start jitter — **keep bloom subtle** so glow comes from the air, not a filter.
9. **Raymarched / Volumetric Smoke & Vapor:** layered soft drifting vapor/steam/smoke wisps lit warmly from nearby sources instead of hard white spheres.
10. **GPU Particles:** vertex-shader-animated instanced dust/snow/spark motes (4 random seeds per particle) catching the directional key & practical beams.
11. **Procedural Physics & Secondary Motion:** pure function of `t` (no black-box physics libraries) for slosh, recoil, falling debris, vapor puffs, and subtle micro camera shake on impacts.

## 22. House Aesthetic: Modern, Realistic, Minimalistic & Cozy (31 Dec 2026)

Standing art-direction rule from the creator: *"from now on our house should be modern realitic minimalistic cozy house."*

- **Palette & materials:** warm alabaster / greige limewash plaster walls, natural **white-oak or warm walnut** vertical wood slats & wide-plank floors, **honed cream travertine / quartz** waterfall countertops, **handleless matte-charcoal/taupe** millwork with recessed shadow-gap toe kicks, **matte-black architectural accents** (slim window frames, minimal pendant lights, faucets, hardware), and soft **linen / bouclé** neutral textiles.
- **Cozy architectural lighting:** warm recessed **LED cove / under-shelf strip glows** (`2700–3000 K`), sleek matte-black pendant light pools, golden morning/evening window sunbeams, and drifting dust motes — balanced with deep soft `4096` shadows so rooms feel serene, lived-in, and cinematic.
- **Curated minimal dressing (never cluttered, never bare):** a few sculpted hero objects per surface (stoneware ceramics, ribbed glass, wooden board, matte vase with olive/green stems, one potted minimalist plant) plus the episode's story props.
- **Never** build dated, rustic, dark-dreary, or plastic-box interiors for house sets again.

## 23. Zack D. Films-Style Animation & Storytelling Toolkit (31 Dec 2026)

Standing art & animation direction from the creator: *"copy zack d animation style on youtube. watch his videos. understand camera movements, character animations, transations, storytelling style. and upgrade our enviroment to create videos like tht."*

- **Use `lib/zack.js` + `lib/alive.js` + `main.film.js` (synced in `studio/template/`):** copy the *craft* (never scripts, phrasing, or branding — Rules §8 & §17). Full breakdown: `videos/_style/zack-animation-style.md`.
- **Camera momentum:** continuous macro-to-micro dives (`macroDive`), 2–5 frame crash zooms with overshoot (`crashZoom`), orbital arcs (`orbitReveal`), dramatic scale pull-backs (`scalePullback`), non-mutating `camSpline`, and damped `impactShake`.
- **Seamless transitions:** pure physical fly-through portals (`kind: 'portal'` in `JOINS`) and smooth cross-section peels (`applyCutaway`) — zero lazy black cuts.
- **Visual clarity & shaders:** seamless gradient studio domes (`makeStudioDome` — bright cyan `day`, deep `bio`, `dark`, `space` — alongside cozy house rooms per Rule 22), Fresnel inner edge-glow (`makeFresnelGlowMat`), wet organic SSS (`makeOrganicSSSMat`), glowing 3D directional arrows (`makeFlowArrow`), pulsing tubes (`makePulseTube`), and 3-point `4096` lighting (`makeStageLights`).
- **Weighted snappy acting:** anticipation → snap → overshoot → settle (`actBeat`), crisp 3-frame expression switches (`snapExpr`), and eyeline-leads-head (`eyelineLead`).
- **10-beat short arc (28–42 s sweet spot):** Frame-1 instant visual contradiction/event (readable muted) → immediate action → complication → inside cutaway → glowing proof → escalation → twist (`~70%`) → scale payoff → debate angle → hard loop.
- **Captions:** keep top `0.18` by default (Rule 20); `main.film.js` exposes optional `W0.captionY` (`0.72`) only when the creator asks for lower-center captions.

## 24. Production Rig, Real CC0 Assets & Lower-Center Captions (31 Dec 2026)

Standing upgrade approved by the creator: *"foot ik, ground aliment, look at, sring bones, cloth collision... hyper realistic. real room, real objectts, real human body language... real anotomy, real water"* + chose **lower-center captions (`0.72`)**.

- **Humanoid rig (`lib/rig.js`):** every MakeHuman HD host shot runs through `updateRiggedHost(...)` — **analytical two-bone Foot IK** (`solveFootIK`), **ground normal alignment** (`plantFeetOnGround` / `sampleGround`), **multi-joint anatomical Look-At** (`applyLookAt`: chest 20% → neck 35% → head 45% + eyes lead), **pure-`t` spring-bone secondary motion** (`springSecondary` / `springFilter`), and **body-cloth capsule collision guard** (`guardLimbClothCollision`).
- **Real CC0 assets (`studio/assets/real3d/`):** photographed interior/bathroom HDRIs (`bathroom_1k.hdr`, `studio_interior_1k.hdr` via `RGBELoader` + `PMREMGenerator`), photo-scanned Poly Haven PBR tiles/oak (`tile_*.jpg`, `oak_*.jpg`), and CC0 binary glTF anatomy (`anatomical_heart.glb` from Mint.gg) — always logged in `SOURCES.md`.
- **Real shower glass FX (`lib/showerfx.js`):** multi-layer sliding droplets, condensation mist patches, pseudo-normal refraction glints & Fresnel edge sheen (`makeDropletGlassMat`).
- **Captions default:** **lower-center (`0.72 * H`)** across `main.film.js` and new episodes (badges sit cleanly below at `0.85 * H` or above — zero face or pill overlap).

## 25. Continuous Improvement via Internet Research on Every Episode (31 Dec 2026)

Standing order from the creator: *"improve it better and beter reserching internet everytime."*

- **Before building every new episode**, search the web for better **CC0 3D models** (Poly Haven, Mint.gg, NIH 3D, BodyParts3D), **higher-detail PBR textures & HDRIs**, **Three.js shader/lighting/animation upgrades**, and **top-performing reference videos in the niche** — so every episode visibly beats the previous one.
- **Log every newly adopted asset & technique** in `SOURCES.md` and `studio/brain/rules/30-engine.md`, and push reusable improvements straight into `studio/template/`.

## 26. 30-Video Cinematic 3D Animation Benchmark Standards (1 Jan 2027)

Distilled from analyzing **30+ top cinematic 3D animation videos** (>870M+ views across Zack D. Films, Matt Rittman, Jared Owen, Animagraffs, fern, Hoog, Blender Studio, TAIKO Studios, Pixar, and Ian Hubert — full breakdown in `videos/_style/cinematic-3d-benchmark-30.md`):

- **Zero dead-tripod shots:** layer subtle `handheldDrift(t)` breathing/micro-roll on hero shots and use `rackFocus(...)` for foreground-to-background depth shifts.
- **Invisible mechanical & anatomical transitions:** use `makeGhostShell` (outer body fades into translucent glowing wireframe, Animagraffs/Jared Owen style), `makeExplodeRig` (radial exploded-view convergence, Matt Rittman style), and `applyCutaway` peels instead of jarring cuts.
- **Color-script storytelling (`lerpColorScript`):** shift key/rim light hue, saturation, and exposure across acts (e.g., warm sunlit setup → cool clinical X-ray tension → golden triumph, Blender Studio / TAIKO style).
- **Grounded studio voids (`makeStudioGrid`):** when isolating floating mechanical/anatomical cutaways in a dark void, anchor them over a radial-fade clinical coordinate grid floor with high-contrast 3-point rim lighting.
- **Silhouette & focal hierarchy (fern / Pixar):** keep background props cohesive and muted so the single hero subject, glowing cutaway, or directional force arrow reads instantaneously on mobile at 0.2 s.

## 26. 36-Video Cinematic Craft Upgrade (1 Jan 2027)

Synthesized from 142 inspected frames across 36 top-performing 3D videos (full study: `videos/_style/cinematic-36-study.md`, contact sheets: `reference/cinematic-36/`). Reuse `studio/template/lib/cinema36.js` (pure `t`, NaN-safe `pow(max(..., 0.0))`) and audit every storyboard with `studio/tools/cinematic_audit.py`:

- **Camera variety:** use `dollyZoom` (twist/dread), `rackFocus` (clue → reaction pull), `focalPunch` (wide panic or telephoto deadpan), `parallaxFrame` (low eye-level scale), and `deadpanSnap` (fast glide + breathing creep). Rotate at least **3 shot scales** (`wide`/`medium`/`close`/`macro`) every ~10 s.
- **Seamless transitions:** pair `portal` and `applyCutaway` with `ghostPeel` (blueprint shell fade), `explodedView` (local-axis part spread), and `drawPhysicalWipe` (solid lens-plane occluder sweep) — zero lazy cuts or fake fades.
- **Anti-primitive modeling & visual hierarchy:** build hardware with `makeBeveledBlock` and closed `makeLatheVessel` (zero raw boxes or open PVC cylinders); code roles with `makeColorCodedMat` (`structural` muted vs `active`/`hero` vivid); mark named parts with `makeHighlightOutline`; show flow/heat/force with `makeAirflowRibbon`.
- **Lighting & narrative color script:** drive mood shifts with `makeStoryColorScript` (desaturated → warm → chiaroscuro → payoff), carve practical pools with `makeChiaroscuroPool`, and separate silhouettes with `makeHorizonHazeLayers`.
- **2–4 s visual event gate:** every beat stays ≤ **4.0 s** (`validateShotBeatSheet` + `cinematic_audit.py`); Frame 1 stages the complete bizarre contradiction + anchor prop readable with sound off.

## 27. Always Perform the Spoken Action & Chase It With the Camera (1 Jan 2027 — HARD RULE)

Standing order from the creator after Ep 32 (`swallowed-gum`): *"always remenber. do actions when saying and focus the camera on tht action and move with it. add this to lessons and do not make this mistake ever again ok?"*

- **Perform every spoken verb physically ON SCREEN at the exact timestamp it is spoken:** if the narrator says *"swallow gum"*, the host raises a real gum wad to their mouth, opens wide, gulps, and recoils. Never leave a character standing idly behind a desk while the narration describes an action!
- **Focus the camera ON the action and physically move WITH it:** track the hero object/hand into the mouth, dive down the throat, ride alongside the falling/moving object through cutaways and tunnels, and push/recoil/shake with the physical impact. Never park the camera on a distant static orbit while the action happens elsewhere.
- **Storyboard gate before Colab:** inspect keyframes specifically at the **exact verb timestamps** (e.g., hand raising, contact/entry, splash/impact, recoil, ride-along) — if the action isn't unmistakably visible and chased by the lens, rebuild that beat before pushing.

## 28. VFX-9 Cinematic Rendering Standard (`lib/vfx9.js` + `lib/rig.js` + `lib/film.js`, 1 Jan 2027)

Standing rendering upgrade requested by the creator: *"add procedural geometry, gpu instancing, pbr matireals, planar reflections, inverse kinematics, partical simulation, subsurfacw scattering, volumetric lighting,per object motion blur."* Every episode from Ep 32 onward leverages these 9 capabilities:

1. **Procedural Geometry (`makeChamferBoxGeo`, `makeSculptedBlobGeo`, `makeOrganicLumenGeo`):** beveled chamfered furniture/props (zero CG razor edges) and FBM-displaced multi-fold biological tissues & blobs with smooth recalculated normals.
2. **GPU Instancing (`makeGPUInstancedField`):** single-draw-call `InstancedMesh` fields with deterministic `aInstSeed` (`vec4`) and GPU vertex-shader wave/sway animation (intestinal villi, slats, foliage, crystals).
3. **Advanced PBR Materials (`makeAdvancedPBRMat`):** photo-scanned Poly Haven albedo/normal/roughness maps enhanced with 3D micro-grain roughness modulation, slope-masked top polish/wetness, and physical clearcoat under AgX + HDRI PMREM IBL.
4. **Planar Reflections (`makePlanarReflector`):** Lengyel oblique near-plane clipped virtual mirror camera with 5-tap roughness softening and Schlick Fresnel falloff on polished studio/architectural floors (cached across DOF jitter passes per shutter time `t`).
5. **Inverse Kinematics (`solveArmIK` + `solveFootIK` in `lib/rig.js`):** Analytical Two-Bone Law-of-Cosines Arm/Hand IK (with clavicle elevation & `easyWrist` guard, locking hands directly onto moving 3D props via `handTargets`) alongside Two-Bone Foot IK & ground normal alignment.
6. **Particle Simulation (`makeParticleSim`):** closed-form deterministic GPU kinematics (initial velocity, gravity/buoyancy, exponential fluid drag, 3D vortex curl turbulence, and elastic surface bounce `bounceY`) evaluated strictly from `t` (safe across parallel Colab workers).
7. **Subsurface Scattering (`makeSubsurfaceMat`):** dual-lobe thickness-aware forward backlighting transmission + red/coral diffuse terminator wrap + wet clearcoat on skin, organs, cartilage, and translucent props.
8. **Volumetric Lighting (`makeVolumetricLight`):** 6-step raymarched 3D FBM air-density god-rays and spotlight cones with Henyey-Greenstein anisotropic forward phase scattering.
9. **Per-Object Motion Blur (`makePerObjectMotionBlur` in `vfx9.js` + `film.js` + `main.film.js`):** per-mesh (`matrixWorld`) and per-bone (`SkinnedMesh` `boneTexture`) screen-space velocity G-buffer clamped safely inside `segOf(t)` (zero portal-cut ghosting!) + 12-tap McGuire depth-aware directional HDR blur before Bloom & AgX.

## 29. Clean Zack D. Films Visual Grammar — Ban UI Clutter, Dark Voids & Bad Proportions (1 Jan 2027 — HARD RULE)

After auditing `swallowed-gum.mp4` against 49 real Zack D. Films Shorts and directly inspected frames (`videos/_style/zack-d-30-frame-study.md`), the creator ordered: *"copy his exact style... and dont change our character apperance."*

- **Bright clean backdrops (ban dark sci-fi voids & prison-bar slats):**
  - Anatomy/cutaway shots use crisp **sky-blue gradient (`#5bb3dc → #d4f0fa`)** so deep-crimson wet organs pop effortlessly.
  - Host shots use clean bright **soft light-grey/white studio (`#d5dde4 → #f0f4f7`)** or real sunlit locations — **never** grey vertical stripe walls or dark wireframe grids.
- **ZERO UI banners, text boxes, status pills, or bottom CTA bars:** the 3D cross-section, color-coding, and character acting tell 100% of the story.
- **Exact realistic scale & cross-sections:** swallowed objects must be **physically tiny** relative to organs (`~1/14th` stomach width); cutaways use **thick pale-pink sliced rims**, **ridged deep-crimson interior rugae**, and **translucent amber/gold gastric liquid** (never flat green slabs, floating white rice sticks, or broken wireframe ghosts).
- **Natural character acting (keep `makeHostHD` look 100% unchanged):** host looks **at the action** (e.g., down at stomach, clutching gut/chest in worry, hand to mouth on swallow, relaxed smile on relief) — never mannequin arms spread wide staring dead at the lens!
- **Sleek subtle captions:** lower-center (`0.72 H`), **sentence-case crisp white (`68px`, thin dark stroke)**, 1–3 words — never chunky screaming 100px ALL-CAPS blocks covering the hero.
- **Shutter-clamp hard rule:** `renderAt` MUST clamp every shutter sample strictly inside `segOf(o)` so zero double-exposed ghost frames bleed across scene joins.
- **2.5–4.0 s shot rhythm:** zero 9–12 s static holds; end on a funny, instant everyday visual payoff (e.g., glossy white ceramic toilet bowl).

## 30. Mandatory 14-Pillar Craft Checklist & Always-Flying Dynamic Camera (1 Jan 2027 — HARD RULE)

Standing order from the creator after reviewing Ep 32 (`swallowed-gum`): *"u forot to add procedural geometry, gpu instancing, pbr matireals, planar reflections, inverse kinematics, partical simulation, subsurfacw scattering, volumetric lighting,per object motion blur.character sculpting, cloth simulation, pbr texturing, set dressing, partical simulation. and dont forget aain in future videos. write this down. and i need dynamic camera moment always moving. not a steady slow camera. always flying acros the subject making curiosity."*

**Every episode from Ep 32 onward MUST actively enable and visually verify ALL 14 pillars (never skip, stub, or turn off `objectMotionBlur`):**

1. **Procedural Geometry:** sculpted organic shapes (`makeSculptedBlobGeo`, `makeCutawayTube`, `makeChamferBoxGeo`, branching surface veins/rugae) — zero bare primitives.
2. **GPU Instancing (`makeGPUInstancedField`):** single-draw-call `InstancedMesh` fields with deterministic `aInstSeed` + GPU vertex sway (villi, ciliary ridges, rising acid micro-bubbles, sunlit dust motes, suspended micro-droplets).
3. **PBR Materials (`makeAdvancedPBRMat`):** physical clearcoat, sheen, metalness/roughness, micro-grain roughness modulation, and slope-masked top wetness/polish under AgX + HDRI PMREM IBL.
4. **PBR Texturing:** real photo-scanned Poly Haven CC0 maps (`map`, `normalMap`, `roughnessMap` from `./assets/real3d/` — tiles, oak, walnut) + high-res procedural canvas normal/bump/albedo maps on organs, porcelain, skin, and fabric.
5. **Planar Reflections (`makePlanarReflector`):** real Fresnel oblique-clipped reflections on polished studio and glazed bathroom tile floors (cached per shutter instant `t` via `setTimeTag(t)`).
6. **Inverse Kinematics (`solveArmIK` + `solveFootIK` in `lib/rig.js`):** hands lock onto real 3D props (`handTargets`) and feet plant cleanly on raycast floors with ground normal alignment.
7. **Particle Simulation (`makeParticleSim`):** closed-form deterministic GPU physics (splash bursts, dissolving sparkles, droplets with gravity/drag/bounce, ambient motes in shafts).
8. **Subsurface Scattering (`makeSubsurfaceMat`):** dual-lobe SSS + forward backlighting transmission on organs, skin, ears, mucosal walls, cartilage, and translucent chewed props.
9. **Volumetric Lighting (`makeVolumetricLight`):** raymarched 3D FBM daylight/studio shafts with Henyey-Greenstein scattering — tuned cleanly to keep Rule 29's bright Zack D. Films readability (never dark/muddy).
10. **Per-Object Motion Blur (`objectMotionBlur: true`):** NEVER disable per-object velocity blur in `world.js`; tag fast hero props with `motionBlurScale: 1.2–1.6` for crisp directional velocity trails clamped strictly inside `segOf(o)`.
11. **Character Sculpting:** preserve the exact approved MakeHuman HD sculpted host (`makeHostHD`: 52 face shapes, strand hair, trimmed beard, pore bump, mottled skin, clear glasses) — enhance with sculpted rim lighting and SSS, NEVER change his appearance.
12. **Cloth Simulation (`attachClothSim` + `guardLimbClothCollision` in `lib/rig.js`):** deterministic GPU vertex-shader fabric ripple/sway on `host.cloth.shirt` driven by breathing, torso turn, and recoil velocity + analytical torso/limb collision guard.
13. **Set Dressing (clean, modern, realistic — Rule 22 + Rule 29):** real architectural grounding (subtle oak/walnut/tile accents, minimal potted plant, frosted daylight window, chrome hardware, branching surface blood vessels on organs) kept softly separated behind the crisp hero silhouette (zero clutter, zero UI banners).
14. **ALWAYS-FLYING Dynamic Camera Movement (NO steady slow drifts):** every shot must continuously **fly, dive, swoop, bank, orbit (60–130°), crane, or whip-track** across and around the subject chasing the spoken action — creating constant parallax and curiosity from Frame 1 to the loop!

- **Standing Channel Rule (Rule 14 locked):** All new episodes are for the **Curious Frame channel** (*"no more personal videos"*).

## 31. HyperFrames Animation & Rendering Pipeline (2 Jan 2027 — HARD RULE)

Standing order from the creator: *"install hyperframe and animate from it now on."*

- **Engine:** **HyperFrames** (`hyperframes` v0.10.87+, `npx hyperframes init / preview / check / snapshot / render`) — HTML/CSS/JS/GSAP/Three.js compositions rendered deterministically frame by frame to MP4.
- **Mandatory Directing & Animation Skill (`directing-3d-films`):** Always read `.agents/skills/directing-3d-films/SKILL.md` BEFORE planning, blocking, animating, or auditing any 3D episode. Enforce its world-geography gate, unobstructed raycast line-of-sight (`Inside action = Inside camera`), Newtonian crash/water/fracture physics, biomechanical acting & water physiology (zero 45° A-pose statues), diegetic 3D cues (zero corner HUD cards), and **100% `1 fps` + `5 fps` final-MP4 timeline audit**.
- **Skills:** Use the installed HyperFrames skills (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `remotion-to-hyperframes`, `style-sampling`, `reverse-any-video`) before authoring or porting scenes.
- **Existing Assets Preserved:** Reuse approved MakeHuman HD host, textures, `mix.wav`, Whisper-aligned word timestamps (`events.json`, `lines.json`), and fonts (`Inter-Black.otf`) by porting Three.js scenes into HyperFrames compositions (keeping Rules 29 & 30 craft standards: Zack D. Films visual grammar, sleek `0.72 H` white sentence-case captions, always-flying dynamic cameras, zero UI banners).
- **Verification Loop:** Run `hyperframes check --json` + `hyperframes snapshot --review` before rendering, open `hyperframes preview` for live Studio review, and inspect a **full `1 fps` contact sheet (100% of seconds, zero skipped) + `5 fps` crash/cut strip** of the encoded MP4 before delivering.








