# What If Every Bee Disappeared? Camera path (Stage 3)

**The camera:** one flowing camera for 42.84 s, with no hard cuts.
- **Six places:**
  - a golden-hour orchard: your DELETE: BEES button, a garden breakfast table, a bee hotel on a post;
  - a wheat field with a row of corn;
  - a market barn: a giant brass balance, then a shelf of four crates;
  - an x-ray family tree (dark blue, glowing);
  - a cacao tree;
  - a wall of hundreds of different bees.
- **The joins between places hide in a whip smear (a directional blur), a white flash or a dark dip:**
  - 5.20 s: your face → the loaf in the field (whip);
  - 7.98 s: the corn → the scale (whip);
  - 10.48 s: the scale → the shelf (whip);
  - 17.50 s: the crates → your breakfast (whip);
  - 20.80 s: your fist → the family tree (dark dip);
  - 26.43 s: the salad → you at the table (whip);
  - 30.45 s: your face → the cacao tree (whip);
  - 33.93 s: the midge → one bee (white flash);
  - 37.88 s: the bee wall → the bee hotel (whip);
  - 40.55 s: the male bee → you at the button (whip);
  - 42.50 s: "So tomorrow..." → frame 1 (whip): the loop.
- **Smoothing:** Hermite-smoothed, never across a join, with motion blur.
- **Snap zooms** on: the push-in, the press, GENIUS, WHEAT, WEIGHT, EASY, the three bee badges, APPLES, BLUEBERRIES, ALMONDS, CRASH, BEIGE, the fist, HUNTING WASPS, VEGETARIAN, THE WASPS, TINY FLIES, TWENTY THOUSAND, ALONE, MALE BEES and STILL GENIUS.
- **Shakes:** on the press (1.5 s), the grain pan slamming down (9.02 s), "crash" (16.83 s) and the wasp reaction (29.21 s).
- **Timing:** follows your approved voice (`build/events.json`, 42.84 s).

**The world clock (separate from your voice and the captions):**
- **0.3× slow-mo** from 1.45 s to 2.55 s: your finger presses the button and the bees pop one by one into sparkles while you keep talking.

**The look:**
- **Orchard:** 70,000 grass blades, rows of apple trees with pink blossom and apples, wildflowers, warm low sun.
- **The button:** a cream console with a teal top and a big glossy red dome, "DELETE: BEES" on the front. Your fingertip lands on the dome (measured every frame so it never goes through).
- **Bees, the wasp and the midge** are our own cartoon models: fuzzy striped bees with big eyes; a shiny wasp with a thin waist and grumpy brows; a small dark midge. The bee wall mixes ten colours (yellow, orange, blue, green, black, white, red…) because real bees come in many colours.
- **Breakfast:** a fruit bowl, jam and a pink smoothie. On "beige" their colours drain to beige; the plain toast stays.
- **Family tree:** glowing x-ray branches; blue wasp branches, one gold branch that becomes the bee.
- **Cacao tree:** pods and small pink-white flowers grow straight off the trunk, as on the real tree.
- **Film finish:** AgX tone mapping, depth of field, bloom and grain.
- **The host:** `PRESETS.host`, unchanged. Props: the button and a slice of toast.
- **No logos, flags or brand colours.**

**Faces (one readable expression per line):**

| Time | Line | Expression |
|---|---|---|
| 0 | "I'm deleting every bee on Earth." | smug |
| 1.3 | the press | excited |
| 2.7 | "No more stings." | smug |
| 4.5 | "Genius." | proud chin |
| 17.5 | "My breakfast is now..." | deadpan |
| 18.45 | "...beige." | sad |
| 19.4 | "Worth it." | deadpan, then proud with a fist up |
| 26.43 | "I deleted the vegetarians." | proud chin |
| 28.3 | (the buzz) | deadpan |
| 29.12 | **"The wasps are still here."** | **oh no** (the one big reaction), eyes on the wasp |
| 30.4 | (whip out) | nervous |
| 40.55 | "Still genius." | smug, then proud chin |
| 41.8 | "So tomorrow..." | sly |

The lip-sync follows your voice's loudness, frame by frame.

## Shot list

| Time (s) | Line | Camera and action |
|---|---|---|
| 0.0 | "I'm deleting every bee on Earth." | **Frame 1:** your finger hovers over the red button; bees buzz round you and the orchard. Slow push. Title on frame 1. Corner tag: "CARTOON BUTTON. REAL BEE FACTS." |
| 1.45 | "...every bee..." | Slow-mo: your finger presses the dome; a small shake. |
| 1.6 | "...on Earth." | Still slow-mo: the bees pop into sparkles, closest first. The camera cranes back over the empty orchard. |
| 2.83 | "No more stings." | Full speed again. Slow push to your smug face. |
| 4.63 | "Genius." | Snap zoom. |
| 5.2 | "Bread? Fine." | Whip to a loaf on a fence post in a wheat field. |
| 6.32 | "Wheat, rice and corn..." | Rise over the wheat. Green tag: "WHEAT · RICE · CORN", sub-line "NO BEES NEEDED (WIND / SELF-POLLINATED)". |
| 6.9 | "...don't need bees." | Pan to the corn; crane up as the wind moves the field. |
| 7.98 | "Most of our food..." | Whip into the market barn: a giant brass balance, a mountain of grain against a little pile of fruit. "BY WEIGHT" sign. |
| 9.02 | "...by weight: safe." | The grain pan slams down (overshoot, shake). Green tag: "≈ 60 % OF FOOD BY WEIGHT", sub-line "FROM CROPS THAT DON'T NEED POLLINATORS". |
| 9.99 | "Easy." | Snap in on the heavy grain pan. |
| 10.48 | "Problem one:" | Whip to two shelves of crates: wheat, apples, blueberries, almonds. |
| 11.19–11.78 | "...three in four main food crops..." | A bee badge pops on apples, blueberries and almonds, one per word; a counter "1 IN 4 → 2 IN 4 → 3 IN 4". |
| 12.42 | "...do better with pollinators." | Red tag: "87 OF 115 TOP FOOD CROPS", sub-line "DO BETTER WITH ANIMAL POLLINATORS · KLEIN 2007". |
| 14.98 | "Apples..." | Push to the apples: they shrink to a few. |
| 15.56 / 16.22 | "...blueberries, almonds..." | The camera moves crate to crate; each one shrinks on its word. |
| 16.83 | "...crash." | Pull back: three near-empty crates, a shake. Red tag: "HARVESTS DROP 40–90 %". |
| 17.5 | "My breakfast is now..." | Whip down onto your breakfast table. |
| 18.55 | "...beige." | All the colour drains out. |
| 19.45 | "Worth it." | Snap to you: plain toast to your mouth. |
| 19.95 | "No more stings." | Fist up. |
| 20.8 | "Problem two:" | Dark dip into the x-ray family tree. At the root: a hunting wasp in a glowing ring. |
| 21.3–22.6 | "Bees evolved from..." | The trunk and branches grow; little wasps pop on the blue tips. |
| 23.18 | "...hunting wasps." | The gold branch turns into a bee. Green tag: "BEES EVOLVED FROM HUNTING WASPS". |
| 24.1–25.0 | "Basically wasps..." | Push to the bee; it wiggles. |
| 25.57 | "...that went vegetarian." | A tiny salad pops in. Tag: "WASPS THAT SWITCHED TO POLLEN". |
| 26.43 | "I deleted the vegetarians." | Whip to you at the table, proud, toast in hand; a nod. |
| 28.0 | (a buzz) | A wasp flies in. |
| 28.9 | "The wasps..." | It stops at your toast, hovering, looking out at us. |
| 29.21 | "...are still here." | **THE reaction:** "oh no", eyes on the wasp, a shake. Red tag: "WASPS: NOT DELETED". |
| 30.45 | "Good news: chocolate's safe." | Whip to a cacao tree; push in to the pods and the flowers on the bark. |
| 32.44 | "Tiny flies pollinate it." | Macro: a midge lands on a flower and hops. Green tag: "CACAO: POLLINATED BY TINY MIDGES". |
| 33.93 | "Twist:" | White flash: one bee, close. |
| 34.9–37.8 | "...there are over 20,000 kinds of bee." | Pull back from 0.4 m to 9.5 m: hundreds of different bees appear in rings. Tag: "20,000+ BEE SPECIES". |
| 37.88 | "Most live alone." | Whip to the bee hotel: a blue mason bee peeks out of its tube. Green tag: "90 %+ OF BEE SPECIES LIVE ALONE". |
| 38.95 | "Male bees can't even sting." | A male bee hovers in. X-ray circle "NO STINGER". Green tag: "MALE BEES: NO STINGER". |
| 40.55 | "Still genius." | Whip to you at the button. Smug. Comment prompt: "WHAT SHOULD I DELETE NEXT? 👇". |
| 41.85 | "So tomorrow..." | Your finger goes back over the button; whip at 42.50 into frame 1. |

## Facts on screen (all sourced in `script.md`)
- **Wheat, rice and corn** are wind- or self-pollinated: no bees needed.
- **About 60 % of global food production by volume** comes from crops that don't need animal pollinators; about 35 % comes from crops that do (Klein et al. 2007).
- **87 of the 115 leading food crops** do better with animal pollination (Klein et al. 2007).
- **Apples, blueberries and almonds** are in the class whose harvests drop 40–90 % without pollinators (Klein et al. 2007).
- **Bees evolved from predatory (hunting) wasps.** "Wasps that went vegetarian" is labelled as the joke summary.
- **Cacao** is pollinated mainly by tiny midges.
- **Over 20,000 bee species; over 90 % live alone.**
- **Male bees (drones) have no stinger;** the sting is a modified egg-laying tube.
- **Cartoon parts, labelled "CARTOON BUTTON":** the button, the bees popping, the beige breakfast, the salad.

## Checks
- **Focus check** (`node render.js check`, every one of the 1,285 frames): **0 problems.**
  - It covers your face, the button, the loaf, the scale, the crates, the breakfast, the wasp, the family-tree wasp and bee, the cacao tree, the midge, the bee wall, the mason bee and the male bee.
  - Each stays in frame and clear of the captions and title.
  - The fast turns it prints are the whip smears themselves, plus a quick snap at 19.33 s (161°/s, from the table to your face).
- **Contact check** (every frame): **0 frames** where you sink into anything or float.
  - Your fingertip is aimed onto the dome every frame and never goes through it.
  - The wasp first landed on the toast where your fingers were; it now hovers just above the toast instead.
  - **Proof it works:** pushing your fingertip 4.5 cm into the button makes the check fail (all 7 test frames flagged: your hand inside the button and the console top).
- **Pace check** (`kit/antigravity/tools/pace_check.py`): 61 changes in 42.84 s (1.42 a second). Longest gap: 1.48 s.
