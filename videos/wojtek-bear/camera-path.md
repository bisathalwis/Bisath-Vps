# Wojtek: camera path (Stage 3)

One continuous camera through three worlds. There are no cuts. The two kinds of hidden join are a **white flash**, where the camera keeps moving through it, and a **dark dip** through funnel smoke. Times come from the approved Chatterbox voice (`build/events.json`).

**Camera smoothing:** the camera is Gaussian-smoothed with a motion-blur shutter. A light handheld float sits on top. An automatic check on every fifth frame confirms that the main character is never blocked by scenery and that the camera never clips through anything.

**Worlds:**

| World | Light | What's in it |
|---|---|---|
| A. Edinburgh Zoo | Overcast and grey | Stone enclosure, rock wall, low wall with a rail, trees, a "WOJTEK" plaque, three veterans. |
| B. Iran, 1942 | Golden desert sun | Road with army trucks, the boy and the cub, a camp of tents with a Polish flag, then the harbour: a concrete quay, the sea, a grey troop ship, a gangplank and a folding table. |
| C. Monte Cassino | Hazy brown | Two field guns, sandbags, craters, dead trees, ammo crates, the ammo truck, and the mountain with the ruined monastery under smoke columns. Guns fire with flashes and recoil, and shells burst. |

## 0.0 – 5.4 s, Zoo (the loop frame)

| Time (s) | Camera | Action |
|---|---|---|
| 0.0 | Close-up of Wojtek in a beret, saluting. Lens 58°. | This is the same image as the last frame, so the video loops. |
| 0.0 – 5.4 | Pulls back and up over the wall. | Two veterans salute him in the foreground. |
| 5.4 | **WHITE FLASH** | |

## 5.4 – 34.4 s, Iran

| Time (s) | Camera | Action |
|---|---|---|
| 5.4 – 9.7 | Descends from 8 m above the road toward the boy and cub. | "1942": wide on the soldiers. "bought": coins change hands. "young boy": the boy and cub framed together. |
| 9.7 – 13.7 | Cub close-up at his eye level. | He drinks milk from a vodka bottle. The boy walks off down the road with his coins. |
| 14.0, 14.8, 15.6 | Rises one step per pop. | Three growth pops on "grew, and grew, and grew". The last time he stands up full size. |
| 16.0 – 17.5 | Half orbit round him. | The background becomes the road, the trucks and the camp. Wrestling with a laughing soldier. |
| 18.0 – 20.3 | Slow push. | Beer ("drank their beer"), then a cigarette ("ate their cigarettes"). |
| 20.3 – 23.0 | **Whip pan** toward the sea, then a flight over the camp to the quay. | "Italy": the troop ship fills the frame. |
| 23.0 – 24.3 | Pushes in to the gangplank. | "One big problem": the British officer with his clipboard. |
| 24.8 – 28.1 | Two-shot of the officer and Wojtek. | "Sorry, chaps": block pose, deadpan. Wojtek's face drops. |
| 28.3 – 30.2 | Push into the sergeant's face. | Sly grin on "had an idea". |
| 30.2 – 31.6 | Tilts down onto the table. | The stamp slams at 30.95 and the red mark appears on the papers. |
| 32.3 – 33.4 | Two-shot. | "Private Wojtek, reporting for duty, sir!": beret on, bear salute, and the officer's clipboard drops. |
| 33.4 – 34.4 | Rises fast up the ship's funnel into the black smoke. | **DARK DIP** |

## 34.4 – 47.35 s, Monte Cassino

| Time (s) | Camera | Action |
|---|---|---|
| 34.4 – 36.3 | Low behind the field gun, looking up at the mountain and the monastery in smoke. | "Battle of Monte Cassino": the guns fire at 35.75 and 36.9. |
| 36.3 – 41.5 | Swings round and tracks Wojtek. | He carries a crate of shells from the truck to the gun. The gunners point and gape. A shell bursts in the haze at 41.05, and he keeps walking. |
| 41.6 – 43.7 | Settles on him. | He puts the crate down, and the sergeant gives him his corporal stripe at 43.25. |
| 44.1 – 47.35 | Round the back of the truck and onto the cab door. | The bear-and-shell badge fills the frame on "a bear, carrying a shell". **WHITE FLASH** |

## 47.35 – 59.47 s, Zoo

| Time (s) | Camera | Action |
|---|---|---|
| 47.35 – 50.3 | Descends from above the trees. | "Edinburgh Zoo". |
| 50.9 – 52.8 | Pans along the veterans. | They wave: "old army friends". |
| 53.25 | | A veteran tosses a cigarette. Wojtek catches it and eats it with a happy huff: "just like old times". |
| 55.5 – 59.47 | Pushes in. | A veteran tosses a beret onto his head (56.75 – 57.5). Wojtek salutes, the veterans salute, and the camera ends on the frame-0 close-up for the loop. |

## Style notes

**Characters are 2.5D:** they keep their hand-drawn outlines and flat colours, plus soft rounded shading lit by each world's sun. They are not 3D models.

**Turnaround views:** characters are no longer one fixed three-quarter drawing. Each one has front, three-quarter, side, back three-quarter and back views, picked from the angle between where the character faces and the camera. Features slide smoothly between views as the camera orbits (see `turnaround.jpg`). Backs show the back of the head, hair, ears, a back seam on the uniform, and a tail on the bear. Arms reaching forward hide behind the body. In emotional beats the main characters are cheated toward the camera so their faces stay readable: the bear up to a near-profile, the sergeant and the officer up to three-quarter. Extras, gunners and veterans turn fully away when the camera is behind them.

**Colourful worlds:** each world has its own sky, sun colour and colour grade.

| World | Light | Scenery |
|---|---|---|
| Edinburgh Zoo | Sunny summer afternoon, blue sky, soft clouds | Leafy trees in varied greens plus a copper beech, bushes, grass tufts, flower beds along the path, a green bench |
| Iran (1942) | Golden-hour side light | Palms, a mud-brick village with blue and green doors, a turquoise-tiled dome |
| The harbour | Same golden light | Turquoise sea; the troop ship has a navy hull with a red waterline and a buff-and-red funnel |
| Monte Cassino | Orange sunset glow behind the smoke | Green-olive mountain and hills, grass, red poppies (the poppy is the symbol of the battle) |

The ground and rocks have normal maps (grass, ripples, mud, rock).

**Badge:** the badge on the truck door is our own stylised drawing of the real idea, a bear carrying a shell. It is not a copy of the historical insignia.

**Storytelling touches:**
- The thrown beret in the last beat is a visual flourish. The narration makes no claim about it.
- The "WOJTEK" plaque at the zoo is set dressing.

**Next stage (after approval):** music and sound effects, the full motion-blurred render, and `publish.md`.
