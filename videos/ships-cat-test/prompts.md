# Prompts — Why Ships Kept a Cat (15s)

## Generation plan

Because this is only 15s, generate the whole thing as **one single continuous 15s take** — no stitching, so no seams at all.

| Step | Model | Settings | Cost (quoted) |
|---|---|---|---|
| 1. Style & cast sheet | `nano_banana_2` (cartoon characters) | 16:9, 1k | 1.5 credits |
| 2a. Draft video (recommended first) | `seedance_2_5`, mode `omni_reference`, sheet as `image_references` | 15s, 9:16, 480p draft, audio on | 45 credits |
| 2b. Finalise draft → 720p | `seedance_2_5` with `draft_job_id` | 720p | ≈ difference to full |
| 2c. (or) Direct full render | `seedance_2_5` | 15s, 9:16, 720p, audio on | 105 credits |
| 3. Captions | ffmpeg + `.ass` word-by-word | local | free |

Voice: try Seedance's native audio first (the prompt includes the narration). If the voice is off, generate VO separately with a TTS model and mix with ffmpeg.

---

## 1. Style & cast sheet prompt (nano_banana_2, 16:9)

```
Character and style reference sheet, white background, five characters standing in a row, all in the same flat 2D stick-figure cartoon style: white perfectly round heads, small black dot eyes, simple line eyebrows and mouths, thin black stick limbs, thick black outlines, flat solid colours, no shading.
1) Deckhand hero: red bandana, white-and-blue striped shirt, rolled brown trousers, deadpan half-lidded eyes, holding:
2) A bright orange tabby cat drawn in the same flat outlined style, smug half-closed eyes.
3) Navy captain: black bicorne hat, big black moustache, navy-blue coat with gold buttons, laughing.
4) Rival captain: tall black top hat, monocle, black coat, toothy smug grin.
5) Three small grey cartoon rats with pink tails and red beady eyes, one wearing a tiny captain's top hat.
Clean character turnaround sheet, labelled poses, Age of Sail theme.
```

## 2. Video prompt (seedance_2_5, omni_reference, 15s, 9:16)

```
Vertical 9:16 animated explainer, ONE CONTINUOUS UNBROKEN CAMERA TAKE, NO CUTS — the camera never stops moving and every scene change happens through a camera move. Flat 2D stick-figure cartoon characters (white round heads, black dot eyes, thin black stick limbs, thick black outlines, flat colours) exactly as in the reference sheet, composited into a stylised cel-shaded 3D Age of Sail world. Fast upbeat male narrator, light sea-shanty fiddle music.

0–2.5s: Start extreme close-up on the smug orange cat in the deckhand's arms; fast crane up and pull back revealing the deckhand walking deadpan up a gangplank onto a big red-brown wooden warship in a sunny harbour, hard noon sun, saturated blue sky, gulls. Narrator: "He brought a cat onto a warship."
2.5–5s: Fast whip pan right along the deck with motion blur, landing on the navy captain (bicorne, moustache) beside cannons, laughing and pointing at the cat; camera half-orbits him, then tilts down to a wooden deck grate at his feet. Captain: "We need cannons, not kittens!"
5–9.5s: Camera flies straight through the deck grate into darkness and emerges in the lantern-lit hold below: warm orange lanterns, god rays through deck planks, floating dust. Slow low glide along barrels: grey cartoon rats gnawing ship's biscuits, chewing a rope, little green stink lines. Narrator: "But below deck, rats were eating the food, chewing the ropes, and spreading disease."
9.5–11.5s: The orange cat pounces past the lens; camera snaps to chase it, racing sideways along a beam as rats scatter, then pushes into a bright round porthole. Narrator: "The cat hunted every one."
11.5–13s: Camera flies out through the porthole over sparkling cyan ocean and sweeps across the water to a black rival ship with gold trim; music drops to silence; smug rival captain in a top hat. Narrator: "The rival ship had no cat…"
13–15s: The rival deck is overrun by rats; one rat wears the rival's top hat and steers the wheel while the rival captain screams in the rigging (small camera shake); camera pulls back to reveal the red warship sailing past in the foreground, the deckhand deadpan, the cat licking its paw. Narrator: "…and got a brand-new crew." Slide-whistle sting.

Smooth eased camera motion throughout, dynamic and energetic, no hard cuts, no static shots.
```

## 3. Captions (ffmpeg, after render)

- 1–2 words per caption, timed to the narration.
- Montserrat Black / Impact, white fill, 8px black outline, soft shadow, centred in the lower third (about 72% down the frame).
- Pop-in animation: scale 80% → 110% → 100% over 120ms.
- Highlight in yellow: **cat**, **rats**, **brand-new crew**.
