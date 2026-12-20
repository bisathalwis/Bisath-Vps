# Episode 21: the three new models (asset prep, 20 Dec 2026)

Built in `build/lib/mq/rewire.js`, on top of the episode 18 engine. Look tests render with
`node look.js` (scene in `build/looktest.html`) into `build/_work/look/`.

| Model | Maker | State |
|---|---|---|
| Elephant mosquito (*Toxorhynchites*) | `makeElephantMosquito({s, seed})` | **Good.** Metallic blue-green iridescent scales, long slender abdomen, plumose antennae, visible iridescent wings, and the signature **down-curved proboscis** that cannot bite. `setFly(t, k)` animates the wings. |
| Predatory larva | `makePredatorLarva({s, seed})` | **Good.** Deep maroon, matte and translucent, dark head capsule, mouth brushes projecting ahead of the head. `wiggle(t, k)` and `strike(t, t0, d)` (wind back, lunge, jaws close). |
| Rearing room | `makeRearingRoom({w, d, h})` | **Good.** Pale insectary: steel racks, 4 levels, white trays of tinted water, bench, jars, ceiling panels. Reads in a fast whip. |

## What was wrong first time, and what fixed it
- **The mosquito read as a fly:** the abdomen was a chain of spheres. It is now a single tapering tube with faint segment rings, lifted slightly, which is what makes it read as a mosquito.
- **The wings were invisible:** they sat perfectly horizontal, so side-on they vanished edge-on. They are now tilted about 35° over the back and always catch light.
- **White paddles on the legs and abdomen tip:** the scale tufts were solid spheres. They are now fine hair brushes.
- **The larva was first near-black, then bubblegum pink.** The first pass was lost in the water; the overcorrection looked like a plastic toy. It is now deep maroon, matte, with the gloss and the emissive taken back off.
- **The larva's mouth brushes looked detached**, because the jaws sat under the head and were hidden by it. The jaws now project ahead of the head.
- **The rearing room was white on white** with the racks out of frame. The racks moved inboard, the light came down, and the water is tinted.

## Still to do at Stage 3 (not blocking)
- The hero macro of the mosquito needs to be posed clear of the orchid stem; in the look test the stem crosses the proboscis, which is the one thing that shot must show.
- The larva's jaws are still mostly hidden from directly above; the eating shot should be staged from the front or side.
- Neither animal has been run through the contact check yet. That happens with the real sets at Stage 3, and props are included in it (house rule).
