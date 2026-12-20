# Episode 21 — camera path and shot list

*"What If Mosquitoes Stopped Drinking Blood?" · 49.79 s · vertical 9:16 · 1080×1920 at 30 fps · loops*

One continuous camera. **No hard cuts** — every join is a whip smear, a white flash or a dark dip, and the
camera is allowed to jump places only inside one.

## The four places

| Key | Place | On screen |
|---|---|---|
| **P** | the pond at dusk | frame 1's forearm macro, the garden flower, you, the egg rafts, under the water, the stump |
| **E** | the leaf studio | the DNA strand, the female and her eggs, the plain-protein block, the grid of a hundred |
| **O** | the blunt-leaf orchid | the elephant mosquito feeding on nectar |
| **L** | the rearing room | racks of trays, reared and released |

Each set sits at its own huge world offset and only one is ever visible, so nothing from another place can
leak into a frame.

## The nine joins

| # | Time | Kind | From → to |
|---|---|---|---|
| 1 | 3.72 | whip (horizontal) | the macro → you at the pond |
| 2 | 8.02 | white flash | you → the DNA strand |
| 3 | 17.55 | whip (vertical) | the protein block → the grid of a hundred |
| 4 | 21.75 | dark dip | the grid → the egg rafts on the water |
| 5 | 33.08 | white flash | you → the orchid |
| 6 | 37.00 | whip (reverse) | the orchid → under the water |
| 7 | 40.02 | whip (vertical) | under the water → the rearing room |
| 8 | 42.30 | whip (horizontal) | the rearing room → your fingertip |
| 9 | 49.62 | white flash | the two buttons → **frame 1** (the loop) |

## Shot by shot

| Time | Line | Camera |
|---|---|---|
| 0.00 | *A mosquito just landed on me and refused to bite.* | macro, 8 cm from your forearm, fov 30. Her needle probes, folds back at 0.75–1.35, she gives up |
| 1.90 | | she lifts off; the camera rises with her and follows the hop |
| 2.95 | | settles on the garden flower, 11 cm out, as she drinks |
| 3.72 | *A viewer asked: could we rewire them to feed on something else?* | **whip.** You at the pond, a slow push from 2.25 m to 1.44 m |
| 8.02 | *Turns out it's already in their DNA.* | **white.** The strand, turning; one rung lights gold at 9.5 |
| 10.72 | *Only the females bite. She needs protein for eggs.* | crane out over the leaf: the female, the red drop at 11.0, the eggs from 12.5 |
| 13.96 | *Blood is just protein. And some females already skip it.* | the drop becomes a plain protein block and she walks past it |
| 17.55 | *In one Kenyan study, three in a hundred laid eggs with no blood.* | **whip.** The grid of 100; three light gold at 18.4; push in to them |
| 21.75 | *And barely lost anything. A hundred eggs against a hundred and twenty.* | **dark dip.** Macro on the water, 25 cm up: raft one at 22.3, raft two at 23.4 |
| 25.77 | *So why still bite me? Blood lets her do it again. And again.* | raft after raft pops in from 25.9; the camera rises and widens to 48° |
| 29.57 | *Here's the twist. Nature already built one that never bites.* | the camera keeps rising and swings round to you; push from 1.5 m to 0.98 m |
| 33.08 | *The elephant mosquito. Adults drink nothing but nectar and sap.* | **white.** Down onto the orchid from 0.6 m; profile first, so the curved proboscis reads; pollen sticks to its eye at 35.3 |
| 37.09 | *Its babies eat other mosquitoes. Hundreds each.* | **whip.** Under the water, just below the surface: the predator larva hanging head-down among four wrigglers; it strikes at 38.2 |
| 40.11 | *And we already breed them and release them.* | **whip.** The rearing room, down the aisle between the racks |
| 42.37 | *The cure for the mosquito… is a bigger mosquito.* | **whip.** It lands on your fingertip at 42.3–43.1 and does not bite |
| 45.05 | *So which do you want? Like to rewire. Comment ERASE to delete.* | the camera pulls back to the stump and the two buttons; your thumb presses the green one at 48.6 |
| 49.62 | | **white flash** back to frame 1 |

## Punches and shakes

`HITS` (a 5 % fov punch): 1.35, 9.5, 12.4, 13.96, 18.4, 22.5, 25.9, 29.57, 34.2, 38.2, 40.11, 42.37, 45.9, 46.9, 48.6.
`SHAKE`: the strike at 38.2, the needle folding at 1.35, the button at 49.4.

## Checks

`node render.js check` over 299 frames (every 5th):

- **0 pass-throughs (SINK)** — props included, as the standing rule requires: the egg rafts, the helix, the
  protein block, the icon grid, the vote buttons, the flower, the predator larva and both elephant
  mosquitoes are all flagged `userData.prop` so the check covers them.
- **0 focus misses**, 0 blocked subjects, 0 IK problems.
- 20 `CLIP` flags, all in the cold-open macro (0.08–0.12 m) and all of them the subject itself — your
  forearm, the mosquito on it and the flower. That is what a macro is; nothing unexpected is in front of
  the lens.

Pace: nothing on screen holds still for more than about 1.3 s (`BEATS` in `lib/world.js` lists all 54 beats).
