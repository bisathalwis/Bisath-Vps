# "They Laughed": the series storytelling style from episode 16

This replaces the "Big-Brain What If?" storytelling (episodes 8–15) at the user's request: "replace our storytelling style with it." The structure is learned from Ricks Clips (see `ricks-clips-storytelling.md`); the stories, characters, titles and wording are always our own.

**The visual style does NOT change** (the user: "dont change our visual sytle"):
- the 3D look-alike host (`PRESETS.host`);
- vibrant, high-detail 3D worlds;
- one butter-smooth camera with no hard cuts (white flashes, dark dips and `whip` smears hide every join);
- word-by-word captions;
- the loop;
- no title text on frame 1;
- soft felt piano under the voice.

## The story
A **true, little-known story**: someone did something that looked crazy, people laughed, and they turned out to be right.
- **Topic test:** the strange action can be shown in **one picture**, there's an obvious reason people would laugh, and the science behind it is simple.
- **Never** a story other channels have already made famous (no storm oil, perfect railroads, the dragon jar seismoscope, the grave bell or the second draw), and never Semmelweis (it is the tutorial's own example).

## The cast
- **The hero:** a real historical person, drawn as a generic cartoon figure (cap or hat, plain clothes) mostly from behind, from far away or small in frame. Never a likeness of the real face. Calm, busy, never answering back.
- **Our host = the loudest mocker.** He laughs first, laughs hardest, and gets cockier every time the hero seems to fail. The payoff lands on him. It keeps the creator on screen and makes it our own.
- **The crowd:** generic 3D townspeople who laugh along.

## The six beats (56–65 s, about 170–200 words)
| # | Beat | ~Time | How it's written |
|---|---|---|---|
| 1 | **Weird action (the hook)** | 0–3 s | One plain sentence of 9–14 words. The reason is hidden, with no date and no setup. Often it ends on a short quoted order or claim. Frame 1 shows that action, already moving, with no title text. |
| 2 | **The laugh** | 3–6 s | The host's mocking line in quotes ("Rocks from the sky? Ha!"), in close-up; the crowd laughs; the hero stays calm. |
| 3 | **"You see,"** | about 6–15 s | The trick explained **once**, early, in 3–5 short lines, through something everyday the viewer has done (a balloon, a puddle, a cardboard box). The viewer is now smarter than the host. |
| 4 | **"Nothing happens" ×3** | 15–40 s | It seems to fail three times, each one true. Each time the host gets cockier ("Now he laughed even harder."). Re-hook every 10–15 s. |
| 5 | **Clue, then payoff** | 40–55 s | A small sign, then the big proof, **shown, not explained**, landing on the host (THE reaction). |
| 6 | **The last line + question** | the last ~5 s | The biggest reveal or a debate-bait line, **with no moral after it.** Then the spoken A-or-B question (the user's idea from episode 15), worded so frame 1 answers it on the loop. |

## Writing rules
- **Narration:** the user's voice as one energetic storyteller, **third person, past tense**, told "the way a kid tells a friend". The host's mocking lines are quoted and said in a smug voice.
- **Sentences:** short, mostly 12 words or fewer.
- **Jokes:** at least 5, always the host getting more confident just before he's wrong. Family-friendly, never mean.
- **The catchphrase "Still genius."** is retired with the old style. The host's last word is a defeated look, not a line.
- **Facts:** every name, date, number and quote verified with sources in `script.md`. No invented quotes: the host's mocking lines are labelled as cartoon dialogue, and a real person's real words are used only when sourced.
- **Speculation is labelled.**

## Look, captions and acting (from episode 17)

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

## Pace and motion (unchanged from episode 8)
- something new on screen every 1–1.5 s (`pace_check.py`, no gap over 1.5 s);
- whip-pans and snap zooms instead of cuts;
- slow-mo on the key moment;
- impacts with squash and shake;
- a sound effect on almost every change (low-passed at about 5 kHz).

## Growth rules (kept)
- **Frame 1:** the funniest or strangest image, plus a hidden Easter egg that pays off at the end.
- **The comment question:** an A-or-B question spoken last and pinned.
- **No like or subscribe cards.**
- **Titles:** short and curiosity-first, one emoji: "Why [people] [did strange thing]" or "The [person or object] Everyone Laughed At".
- **`publish.md`** ends with the upload checklist.

## Worked example
Episode 16 (`flying-bet`): the Wright brothers. It is rewritten as v2 in this style when picked.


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
