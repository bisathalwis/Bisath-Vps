# Mistakes log: what went wrong before, and how not to repeat it

Read this before every episode. Each entry runs symptom → cause → fix → how to catch it.
**Add a new entry every time the creator corrects you or you catch your own mistake,** and add it in the same turn.

## Voice

1. **The voice sounded deep and had wrong words and odd pauses** (synthetic voices).
   - Cause: a deep TTS voice and no word check.
   - Fix: now the creator records the voice, and `voice_qa.py` checks every word.
   - Catch: run `voice_qa.py`; it must print all OK. Flag any deep or flat take to the creator.
2. **The voice crackled** (episode "bat bombs").
   - Cause: the voice was levelled too hot and then squashed with a limiter, and float audio over full scale was saved as 16-bit.
   - Fix: one gain per line, a −1 dBFS safety limiter only, and float-safe writing.
   - Catch: count clipped samples (must be 0) and listen to the loudest line.
3. **"It sounds robotic... do not make that mistake again ever"** (Jensen).
   - Cause: every line was time-stretched to 1.15× and pitch-shifted up to keep pace.
   - Fix: never stretch or shift. Pace comes from a tighter script and from cutting silence.
   - Catch: search your code for `atempo`, `rubberband`, `resample` and `pitch` before you mix.
4. **"Lack of reactions, emotions, and not energetic. The start is not energetic"** (hole through the Earth).
   - Cause: a calm delivery, and the opening line was no punchier than the rest.
   - Fix: write the hook with "?!" and "!"; give the creator Eleven v3 tags (`<excited>`, `<gasps>`); measure with `energy.py`.
   - Catch: the opening line must have the highest punch (≥ 6.5 dB) and pitch range (≥ 8 st). Report the numbers.
5. **The voice was synthesised after the creator had said they'd provide it.**
   - Cause: the agent defaulted to TTS to "save time".
   - Fix: never use TTS. Give the copy-paste script and wait.
   - Catch: a Stage 2 deliverable is always *their* file.
6. **A word turned into a different word after trimming** ("bats" became "but").
   - Cause: a hard silence trim cut the soft "s" and "t" endings.
   - Fix: trim relative to the peak, with 20–80 ms of padding, and only where the audio is really silent.
   - Catch: `voice_qa.py` WORDS.
7. **Dead air lowered average view percentage** (Ships Cat: first word at 0.30 s, a 2.8 s gap, a 2.0 s tail).
   - Fix: the voice starts at 0.0; gaps ≤ 0.6 s; tail ≤ 0.3 s.
   - Catch: `retention_check.py`.

## Music and sound

8. **"The sounds are too noisy and hurting ears"; "the narrator sounds like radio."**
   - Cause: bright SFX, hats and claps; a low-passed voice; `tanh` saturation.
   - Fix: low-pass the music at 4.5 kHz and the SFX at 5 kHz, never filter the voice, use a clean limiter, and target −16 LUFS.
   - Catch: measure the share of 2–5 kHz energy, and loudness.
9. **"I don't like this guitar background music"** (Jensen).
   - Cause: Karplus-Strong plucks and saw leads.
   - Fix: soft felt piano only.
   - Catch: grep `audio.py` for `pluck`, `saw`, `square`, `hat`, `snare` and `clap` before mixing.
10. **True peak was −1.9 dBFS after encoding, although the WAV was under −2** (episode 3).
    - Cause: the AAC encoder adds peak.
    - Fix: measure the MP4, lower the mix gain slightly, then remux with `-c:v copy`.
    - Catch: `make_video.py` does this automatically.

## Characters and physics

11. **"The one who's bringing the cat is just floating."**
    - Cause: the root was moved without planted feet; hands didn't touch the prop.
    - Fix: leg IK onto planted feet, and arm IK onto real contact points on the prop.
    - Catch: `check` IK entries, plus looking at the stills.
12. **"They don't have fingers."** Hands always have fingers.
13. **"Why can we only see the sides of the character?"** Characters must turn properly (front, ¾, profile, back) and face the camera on "you".
14. **The hand reached across the body to press the button** (episode 3, caught in review).
    - Cause: the `R` arm was used for a target on the body's −x side.
    - Fix: use the L arm, and re-render only the affected frames before delivery.
    - Catch: for every reach or press, check which side of the body the target is on.
15. **The host likeness was off:**
    - a bulky beard, so a `'trim'` style was added;
    - a low hairline;
    - grey-looking irises, so `eyeHi` was added;
    - sideburns too wide, so they were narrowed.
    - Fix: iterate the look tests (turnaround plus the backyard still) before using the character in an episode.
    - Catch: compare side by side with the creator's description, and show the creator any change.

## Camera and look

16. **Frames washed out to white** (episode 3, at 16.0 s).
    - Cause: the camera sat just inside the additive atmosphere sphere.
    - Fix: fade the atmosphere with camera distance.
    - Catch: contact sheet at every 2–3 s, looking for any near-blank frame.
17. **The tidal bulge covered the whole planet.**
    - Cause: the base radius was too big.
    - Fix: R − 1.5 and a gentle scale.
    - Catch: render a still of every new effect at its peak.
18. **The chart was unreadable under bloom.**
    - Fix: draw it on a dark navy card with white labels.
    - Catch: read every tag and chart on the contact sheet.
19. **The tag text was clipped.**
    - Fix: auto-fit the text width in `makeTag`.
    - Catch: read every tag at its largest size.
20. **The focus check missed the wave;** the focus point had the wrong sign.
    - Fix: correct the point.
    - Catch: when `check` and your eyes disagree, suspect the focus point first.
21. **Static key next to a tracking key, so the subject flew off-frame** (Hermite overshoot).
    - Fix: make neighbouring keys track the same subject.
    - Catch: `check` "off-frame".
22. **Grey, flat worlds; "more realistic graphics, colourful backgrounds."**
    - Fix: a strong time of day, coloured sun and sky, fog, a grade, and dense foreground life.
    - Catch: ask "would this stop my thumb?" for frame 1.
23. **Light shafts and emissive windows went blank white.**
    - Fix: fade by view distance; keep emissive ≤ 1.5.
24. **The camera didn't capture key moments; "more dynamic and energetic camera, capture everything important perfectly"** (Netflix).
    - Fix: a focus check per important thing, zoom punches on hits, whips between beats, shake on impacts.
    - Catch: `check` must report 0 problem frames.

## Process

25. **A delivered video was re-rendered to retrofit a fix ("Do not rerender the balloon video").**
    - Fix: never. Put the lesson into the next episode.
26. **A sound complaint was answered with a full re-render.**
    - Fix: remux the audio only (`-c:v copy`).
27. **Stages were skipped.**
    - Fix: stop after each stage and wait for "Approve".
28. **The publish pack was missing** (the creator had to ask).
    - Fix: write `publish.md` after every video, and paste it in full.
29. **Copying a reference:** "make it on our own style, don't copy the reference."
    - Fix: take only the idea. New lines, new title wording, our own look and our own music.
30. **A fact was told wrong:** for example, saying Musk "started Tesla" (he invested and led it; Eberhard and Tarpenning founded it).
    - Fix: verify every claim with a web search at the script stage, and list sources in `script.md`.
31. **A multi-step edit script failed halfway,** and running it again would double-apply the edits.
    - Fix: after any failure, check what already applied (diff the file) before re-running.
32. **Asking for a voice clone of a real narrator.** It was declined politely each time.
    - Fix: offer the ElevenLabs voice library or the creator's own voice.
33. **"Why are my videos not getting more than 20 likes?"**
    - The diagnosis was: no consistent lane, weak or slow hooks, a flat voice, and no comment prompt.
    - The fix was:
      - lock the "What if?" lane;
      - an answer-first hook at 0.0 s;
      - an energetic voice;
      - a comment prompt drawn in the render;
      - a pinned comment;
      - a series playlist;
      - consistent thumbnails.
    - Keep it that way. Ask the creator for stayed-to-watch numbers and record them in `videos/WHAT-IF.md`.

34. **"See my channel looks ugly."** The grid mixed 4 art styles, used mid-video frames with stray caption words as covers, and had headlines running edge to edge so the tiles merged. The banner and logo didn't match the videos.
    - Fix: the old 2D videos were made private (the creator's choice); there's a plain-style banner and logo (`videos/_brand/`); headlines stay within 82 % of the width.
    - Catch: look at a mock-up of the channel grid at phone size before delivering a thumbnail.

35. **"The man sinked in to the sofa... Characters dont ever sink to objects"** (episode 9, 45.3 s).
   - Cause: the sofa prop (cushion top 0.58 m) was never sized to the host's seated body (seat contact = `sit − 0.077`). The hips sat about 16 cm inside the cushion. The new contact test then also found boots 2 cm into the hill (placed on the terrain formula, not the rendered mesh, and ignoring that the soles reach below the origin), a cable through the feet, and a hand through the phone.
   - Fix: a sofa built to the measured body; feet planted on the raycast terrain plus the measured sole depth; cables on the rendered ground; hands beside props; a two-step hand path.
   - Catch: the **contact test** in `render.js check` (SINK, below ground, FLOATS) on all frames, with 0 allowed. A deliberately sunk pose must make it fail.

36. **Everyone-gone (first long video): mistakes the creator had to point out.** Repeated words and crackles at voice joins; empty, prop-less shots; a host who stood still; the subway flood not visible; the ⏩ icon vanishing before its effect ended; glitchy joins and a camera bug; "dead space" where the named thing wasn't on screen; explanations without animations; a robotic host.
   Cause: shots were built from the script without checking each line against what's visible, and checks came after the render. Fix: v2 (explainer cutaways, real whips, smoothed host, frame QA). Catch: house rules §10 and §11 (line-to-visual check on the storyboard, voice transcript diff, frame QA).
37. **Everyone-gone: mistakes caught in production.** The render died 3 times (the cloud container was reclaimed while the session was idle); preview and mix scripts failed silently or crashed on their first real run; explainer sound effects mixed 27–35 dB under the voice (inaudible); the speed counter covered the ⏩ icon; a 117 MB MP4 (over GitHub's limit); YouTube tags at 534 characters (over the 500 limit) pushed before checking; 4 Shorts made without asking.
   Fix: detached render plus a re-armed watcher; scripts tested on a tiny input first; sound groups measured; overlays checked at the start, middle and end; limits checked before delivery; extras only on request. Catch: house rules §11.
38. **"dont add flikering visuals in to video"** (17 Dec 2026). The v2 fast-forward effect used per-frame noise, tape-tracking bands and scanlines.
   Fix: no frame-to-frame random change in any effect; flashes at most 3 a second and eased. Catch: the flicker check in `frame_qa.py`.

39. **Episode 22 (spiders-gone), Stage 3: eight faults that only showed up in rendered frames.**
   - *Legs read as cardboard tubes.* `makeLeg()` builds a limb from three 8-sided cylinders with sphere joints. Fine at normal scale, faceted mush in macro. Fix: one smooth `tube()` swept through root → knee → mid → foot with 14 radial segments. Catch: render any new animal at its tightest camera distance before anything else.
   - *A dark material rendered pale grey.* `sheen` on a `MeshPhysicalMaterial` adds a bright layer over the base colour; under AgX tone mapping plus a bright key, a `#1d1208` body came out bone white. Fix: sheen at most 0.06 on dark chitin, none on legs or the face plate. Catch: if a colour change has no effect in frame, the base colour is not what you are seeing — bisect with a plain `MeshStandardMaterial` in a loud colour.
   - *A prop placed 5 km away.* Sets live at large XYZ offsets. `FLY.g` is a child of `SETS.W`, so writing a **world** position into `.position` double-offsets it. Fix: set-local coordinates for children, `getWorldPosition()` for labels and focus. Catch: the same bug hit the host in the garden the same day — any `X.g.position.copy(Xw(...))` on a set child is wrong.
   - *The balance was wider than a 9:16 frame.* Fix: beam 1.62 → 1.18, hang 0.78 → 0.56. Catch: measure explainer props against the frame, not against the room.
   - *The host stood inside the hall table*, 190 body points inside the top. Fix: the button moved to the near corner of the table and the host beside it, both inside the 0.555 m arm-IK reach. Catch: the contact check, with props included.
   - *A held shoe passed through the thigh* when the arm hung down, and through the chest when it was raised. One fixed offset cannot do both. Fix: the hold offset changes with the pose.
   - *A crop billboard passed through the lens* (0.021 m, inside the 0.03 m near plane). Fix: the planting loop keeps a 0.62 m corridor clear along the camera's dive. Catch: `render.js check` prints the closest geometry per frame — compare it with the camera's near plane, not with zero.
   - *The last two seconds were a frozen hold.* Fix: the thumb hesitates and the dome warms up. Catch: `pace_check.py`, which flagged a 1.94 s gap.

40. **Reading the focus check honestly.** "Subject out of frame" fires when the *declared* subject is off-screen, so a shot that moves from one subject to another must re-declare it. Renaming the subject per shot took episode 22 from 599 problem frames to 174, and the 18 that remain are two deliberate 0.3 s macro moves. Do not silence the check by pointing it at nothing — point it at whatever is actually on screen, and if that is nothing, the shot is the problem.

## 41. Diagnosing a video too early, from too little data (23 Dec 2026)

**What happened.** Ep 21 (the mosquito sequel) had 1,266 views, 21 likes and 0 comments. It was called a flop "at 24
hours", blamed mostly on its title, and retitled. The video was only about 14 hours old. The comparison used ep 18's
two-day total, and the hook advice that followed was built from 9 of our videos.

**What is true.** It is behind: ep 18 had 3,561 views at 11 hours. But 1.2K is what nearly every new Short gets first,
and the cause is unknown until "stayed to watch" is read in Studio. Most Shorts views come from the feed, where the
first frame matters more than the title. We found no YouTube source saying that a retitle restarts a Short.

**Rules from this:**
- Work out the age from `publishedAt`, and compare videos at the same age.
- Read "stayed to watch" before naming a cause.
- Check every video, and other channels, before stating a pattern. Read `videos/WHAT-IF.md` first.
- A sequel's opening must still work for someone who never saw part one. (A sensible guess, not yet proven.)

## 42. The host's hand came off in the most important shot (23 Dec 2026)

**What happened.** In ep 22's last 2-3 seconds, in close-up on the button, there is a dark gap between the host's
forearm and hand. It was delivered as "0 flags" and scheduled. The forearm was an open tube that stopped short of the
wrist; a thin gap shows in wide shots too, but nobody notices it there.

**Why the checks missed it.** They look for objects passing through each other, flicker and black frames. None of them
looks for a hole in a body.

**Rules from this:**
- The forearm is closed in `spiders-gone/build/lib/human.js` and `studio/template/lib/human.js`. Copy new episodes
  from one of these, never from an older build.
- Before delivery, look at one full-size frame of every close-up of the host's hands and face.

## 43. A brand plan that was a template (23 Dec 2026)

**What happened.** Asked for a brand, I made a rule that every "vanish" video must use the same button, sounds and
question, and wrote channel text saying "Every video, I press it". YouTube's policy names that pattern as one that
can't earn. I had not read the policy. The same text also claimed "sources in every description", which was false.

**Rules from this:**
- Read YouTube's own policy page before proposing anything that repeats across videos.
- A brand is the character and the look, never the plot.
- Check a claim about the channel against the channel before writing it.

## 44. The contact check was blind to late props (ep 23)

It made materials two-sided once, on the first frame, so a prop added to the scene later (suitcase, cup) was never
tested. Ep 22 was checked with that version. Copy `main.js` from `watermelon-floor/build`: it prepares every frame, and
hollow sets take `userData.room = true` (inside is right, poking out is the error).

## 45. A clean contact number can still be a wrong picture (ep 23)

Moving the hands away until the check read 0 left the watermelon floating. After any grip change, look at the frame full
size: thumb on one side, fingers on the other, touching.

## 46. White, plastic-looking arms were in an approved storyboard (ep 23)

The bright window reflected off the host's bare forearms. The small storyboard pictures hid it; it was found after the
full render had started. Before a full render, look at full-size crops of the host's arms and hands in every scene. Fix
the lights or use a less shiny copy of the arm skin; never change the host's skin colour or face.

## 47. The last frame was cut by `-shortest` (ep 23)

`make_video.py` encoded 1,476 of 1,477 frames, which breaks a loop that lands on frame 1. Fixed in both copies of the
tool. Still count the frames in the MP4.

## 48. One doubled frame after a scene change (ep 26, caught before the render)
The camera in the boat rides the waves, but it was asked for its place before the new scene's waves were set. For one pass it used the last scene's sea, so one frame per page showed everything twice.
**Rule:** anything the camera reads (waves, positions, levels) must be set from the time alone, before the camera asks. Test it: draw a frame alone, then again right after a frame of every other scene. The two pictures must be the same.
The same test found a second one: the fog under water used the previous pass's camera, because two settings in `lib/film.js` shared a name.

## 49. Wrists bent like rubber (ep 26, caught before the render)
Hands that held a page stood straight up while the forearm lay flat: a 70 to 90 degree bend.
**Rule:** measure the angle between forearm and hand over the whole video. Above about 60 degrees, turn the hand with the forearm and let the thing it holds stay upright (`easyWrist` in `lib/hosthd.js`).

## 50. "this gonna get viral in -10million" — Ep 30 looked like 2 primitive shapes for 54 seconds (31 Dec 2026)
- **Symptom:** The rendered `shower-knob.mp4` had only 2 recycled scenes (a bare bathroom corner + two straight PVC pipes with a pink sphere "heart" and spaghetti-stick rain), host never touched the knob, blank beige wall sweeps (`01s, 04s, 52s`), host sliced in half (`03s, 51s`), tube swallowing bottom pill (`15s`), double-headed overlapping arrows (`t_19s.jpg`), knob turning blue during `"steams"` (`47s`), and 6–10 s holds with ZERO new visual events matching spoken lines ("twenty minutes", "muscles go floppy", "three coffees").
- **Root cause:** Treated `0 problem frames` and 6 cherry-picked stills as proof of quality; layered `zack.js` camera calls on top of bare primitive geometry instead of building a distinct, bespoke visual event for every 2–4 s beat.
- **Fix (standing standard for ALL future episodes):**
  1. **New visual event every 2–4 s** matching the exact noun/verb spoken (never hold one tube/corner for 8–10 s).
  2. **No blank wall sweeps, no half-cropped hosts, no pill/label collisions** — inspect a **1 fps full-video contact sheet** (not 6 cherry-picked stills!) before pushing to Colab.
  3. **No raw primitives as hero anatomy/props** (never a sphere as a heart, never straight PVC cylinders as blood vessels, never flat sticks as rain, never a sticker box on a cylinder as a hero dial).
  4. **Sync prop state to the spoken words** (never blue during `"steams"`) and flip arrow/shader modes cleanly without mid-transition double-mesh glitches.
  5. **Characters physically interact** with hero props (hand turns knob, body reacts to steam/frost) — never stand stiffly dressed in sneakers beside a running shower for 20 seconds.
- **Catch:** Full-timeline 1 fps contact sheet inspection + line-by-line visual audit table BEFORE delivering any storyboard or Colab link.

## 51. "there is no actions... the guy is just standin... camera didnt move vith the gum" (ep 32 `swallowed-gum`, 1 Jan 2027)
- **Symptom:** The narrator said *"You just swallowed your gum"* while the host stood idly behind the desk with no gum, no hand-to-mouth swallow, no gulp recoil, and a wide static/orbital camera that never tracked the gum down the throat, into the acid splash, or through the peristalsis tunnel.
- **Root cause:** Built the room and anatomy sets cleanly, but defaulted to idle host arm sway and generic orbiting cameras around each set instead of choreographing the exact physical verb and locking the camera onto the moving hero prop.
- **Fix:** Added a real pink gum prop entering the host's mouth (`0.0–1.25 s`) with arm raise → gulp recoil → panic spread, camera tracking hand→mouth→recoil→throat dive, vertical gum-chase down the ghosted BodyParts3D stomach, acid plunge + radial splash ring + bounce, and a live ride-along chase camera beside the gum through the squeezing peristalsis wave rings (`38c5ef3`).
- **Catch:** **Rule 27** — before pushing any storyboard or Colab render, inspect keyframes at **every major spoken verb timestamp** and verify (a) the physical action visibly happens on screen and (b) the camera focuses on and moves WITH it.

## 52. "is this even realistic? ... watch every frame do not skip one" (ep 33 `sinking-car`, 2 Jan 2027)
- **Symptom (full 46/46 s `1 fps` audit of `sinking-car-hyperframes.mp4`):**
  1. Box-shaped toy sedan & smooth plastic cone trees instead of a sculpted real car GLB, real rocky mountain valley, real PBR grass/asphalt/riverbed, and photo-captured overcast HDRI.
  2. Flat opaque cyan `cabinWater` plane slicing horizontally across the host's face & chest (`16–25s`, `26–29s`).
  3. Camera clipped straight INSIDE the host's head/glasses & orange punch tool (`28–29s` showing floating red shards & black disc!), jammed behind the steering wheel (`17–18s`, `24–25s`), and blocked by a solid blue door (`10s`).
  4. Blank empty water frames (`2–3s`) & host leaping/standing stiffly sideways above the car (`35–37s`) instead of swimming horizontally/diagonally out the window; stiff T-pose arms waist-deep (`40–45s`) with crushed dark polo/hair.
  5. `hyperframes open` printed `"opened": true` while leaving `own-projects.json` empty and no HyperFrames protocol registered, so the desktop app never showed the project.
- **Root cause:** Trusted partial 6-frame/12-frame checks instead of a **full 46/46 s `1 fps` sheet** + built hero cars/mountains/trees from raw box/cone primitives instead of downloading real CC0 HDRIs, PBR texture maps, and sculpted GLB models.
- **Fix:** Download real Poly Haven CC0 HDRI + PBR textures (`asphalt`, `concrete`, `mountain_rock`, `grass`, `riverbed`), sculpted `ferrari.glb` (real aerodynamic curved bodywork, interior, wheels, glass, lights) + local `GLTFLoader`/`DRACOLoader`, fix every single camera clip & `cabinWater` slice, build real procedural displaced rocky mountains + lush grass riverbanks, and verify **ALL 46/46 seconds** visually before delivery.
- **Catch:** ALWAYS inspect a full `1 fps` contact sheet covering **every single second (zero skipped)** of the *actual rendered MP4* before delivering any video.

## 53. Closed-roof logic, realistic crash physics, complete bridges, true motion blur & real planar reflections (ep 33 `sinking-car`, 2 Jan 2027)
- **Symptom:**
  1. Used `ferrari.glb`, which is an **OPEN-TOP Spider convertible** — nonsensical for a "trapped inside a sinking car breaking the window" thriller!
  2. Unrealistic **180° underwater turntable yaw spin** (`lerp(Math.PI, 0.0, turnU)`) + short abrupt fall with zero real parabolic bridge launch physics.
  3. **Incomplete floating bridge deck** ending visibly in mid-air without abutments anchored into the mountain banks.
  4. `makePerObjectMotionBlur` clamped `tPrev = Math.max(lo, time - 1/30)` across cuts & used mild blur scale so fast crash motion looked unblurred; `riverReflector` sat slightly off-axis with no underwater backface handling / subtle ripple distortion.
  5. Shoes poked below the shallow sports-car floorpan (`9–10s`), and shallow-angle front windshield HDRI glare blocked the driver's face (`19–21s`, `26–29s`).
- **Root cause:** Prioritized grabbing the first flashy GLB car (`ferrari.glb` convertible) instead of verifying **story logic (closed roof!)**, real ballistic physics, **continuous grounded architecture (bridge abutments!)**, and real **reference YouTube cinematography**.
- **Fix (hard rules for ALL future vehicle / crash / architecture episodes):**
  1. **Story-logic asset check FIRST:** A trapped-car escape MUST use a **CLOSED-ROOF sedan/SUV** with real doors, roof, B-pillars, and full side/front/rear windows (NEVER a convertible!).
  2. **Real ballistic crash physics:** Parabolic launch trajectory `(z(t) = z0 + v0*t, y(t) = y0 + vy0*t - 0.5*g*t^2)`, engine-heavy nose-down pitch, natural roll — **ZERO magical 180° yaw spins underwater!**
  3. **Complete grounded architecture:** Bridge decks MUST extend solidly into concrete abutments anchored inside both mountain banks — NEVER leave floating slab ends visible on camera!
  4. **Visibly crisp Motion Blur & Planar Reflections:** Keep true `tPrev = time - 1/30` (never collapsed to `time` inside shots!) with authentic shutter blur (`strength 1.15–1.35`, velocity clamp generous enough for fast crashes) + Fresnel-distorted planar river reflections visible from above water AND Snell's window refraction from underneath.
  5. **Always study real reference 3D films on YouTube** before finalizing shot lists, lighting, and cuts.

## 54. Exterior "fender-cam" blocking, perpendicular bridge travel, dry flood shots, floating bank rocks & 45° A-pose treading water (ep 33 `sinking-car`, 2 Jan 2027)
- **Symptom (full `1 fps` + `5 fps` MP4 audit of `517befd`):**
  1. Car drove **perpendicular widthwise** across a narrow `7.8 m` bridge strip with a guardrail beam already intersecting the front wheel at `t = 0.0 s`, unbent white rail sticks flying ahead faster than the car (`0.6–1.6 s`), and sparse polka-dot splash spheres with zero hydrodynamic slap deceleration (`1.52 s`).
  2. **Exterior "fender-cam" (`4–34 s`):** Cameras stayed `2–3 m` outside the doors, filling `50–70%` of the frame with blue fenders, tire treads, A-pillars, and an empty side mirror (`22–25 s`) while hiding the spoken door-latch pull, rising cabin water (`11–13 s` looked completely dry), seatbelt release, window switch press, and corner glass strike (`30–32 s`).
  3. Underwater kelp poked above the waterline into the sky (`8–9 s`, `19–21 s`), shore boulders floated mid-water like flat UFOs (`35–37 s`), top-left HUD cards sat on screen for 45 s, and the host stood vertical chest-deep in a **45° dry-land A-pose** for `7.6 s` (`38–45.6 s`).
- **Root cause:** Placed cameras safely outside the GLB vehicle instead of inside the cockpit with raycast line-of-sight to each acting hand/prop, placed shore props at fixed `y` instead of `terrainY(x, z)`, and used dry-land upright posture for surface treading.
- **Fix & Catch:** Codified permanently in `.agents/skills/directing-3d-films/SKILL.md` (and `~/.gemini/config/skills/directing-3d-films/SKILL.md`): `Inside action = Inside camera` + `assertLineOfSight` raycast gate, diagonal highway travel (`25°–40°`), `F_drag ~ v²` splashdown slap + rising interior cabin meniscus, `terrainY(x, z)` grounded set dressing, waterline shoulder bobbing + underwater horizontal hand sculling (`handY < waterY - 0.12`), zero corner HUD cards, and mandatory `1 fps` + `5 fps` full-MP4 audit.

## Template for new entries

```
N. **<symptom, in the creator's words if they said it>** (episode).
   Cause: <root cause>. Fix: <what you changed>. Catch: <the check that now catches it>.
```
