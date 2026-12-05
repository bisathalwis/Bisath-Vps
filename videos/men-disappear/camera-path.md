# What If Every Man Disappeared? Camera path (Stage 3)

**The camera:** one continuous camera for 47.2 s, with no hard cuts.
- Nine world changes are hidden inside white flashes or dark dips while the camera keeps moving:

  | Time | Join |
  |---|---|
  | 5.40 | white |
  | 8.90 | dark |
  | 20.85 | white |
  | 24.95 | dark |
  | 29.55 | white |
  | 33.88 | dark |
  | 40.17 | white |
  | 44.55 | white |
  | 46.45 | white (into the loop) |

- The move is Hermite-smoothed, with motion blur and a small dutch tilt on most shots.
- Story hits get a quick zoom punch: VANISHED, FOUR BILLION, ME, PLANES, 19, PRISONS, 94%, POWER, 97, IMPOSSIBLE, WRONG, LEONIE, NONE, EGG, BABIES, BOYS, HUG.
- A small shake hits on the POOFs and WRONG.
- Times follow your approved voice (`build/events.json`, 47.19 s).

**The 3D world (all our own designs):**
- No logos, no flags, no airline names and no real people's likenesses.
- **"You":** the host character, with the same look as the look test, unchanged.

**The sets:**
- **S. Your street:** the mint-and-coral house on a golden morning. The neighbours are Gran, the mail carrier, a jogger, a man with a newspaper and a man next door.
- **W. The waiting room:** our own idea of where the men went. It is an endless white room with rows of seats full of men, a ticket machine and a NOW SERVING screen.
- **E. Down there, at dusk:**
  - an airport with three plain white planes and a GATE departures board;
  - a cutaway prison block;
  - a city whose towers go dark, with an electrician's pole left behind.
- **A. The aquarium tunnel:** a zebra shark (Leonie, 2016) glides overhead.
- **D. The New Mexico desert:** whiptail lizards on a red rock.
- **L. A bright lab:** a white mouse in a clear box (the 2022 single-egg mouse).
- **K. A jungle island beach:** a Komodo dragon by her nest.

| Time | World | Camera move | Join out |
|---|---|---|---|
| 0.0–5.4 | **S. Your street** | Frame 1 is already moving under the title while you sip your coffee. On "vanished" every man POOFs into sparkles and the newspaper flies up. Then a wide swing over the street ("~4 BILLION / MEN + BOYS", "GONE. POOF.") and a push in on you ("INCLUDING ME?!"). You POOF and the mug drops. | WHITE at 5.40 |
| 5.4–8.9 | **W. The waiting room** | You sit up relaxed with a ticket card, thumbs up. The camera rises over endless rows of seated men: "THE WAITING ROOM". You point down. | DARK at 8.90 |
| 8.9–12.9 | **E. The airport** | Out of the dip at dusk ("DOWN THERE?"): three parked planes. Push in to the empty cockpit window as the pilot card shows 19 of 20 pilots vanish ("19 IN 20 ARE MEN"). The departures board flips to CANCELLED: "ALL FLIGHTS: CANCELLED". | (none) |
| 12.9–16.0 | **E. The prison** | Glide over the cutaway cell block ("~94% OF PRISONERS / ARE MEN"). The doors swing open on empty cells: "EMPTY.", "OVERNIGHT". A mop bucket rolls down the corridor. | (none) |
| 16.0–20.85 | **E. The city** | Rise over the city as the towers go dark block by block: "POWER CUT". Then down to the pole: a ladder, a tool belt and a hard hat, with nobody there ("97 IN 100 ELECTRICIANS / ARE MEN (IN THE US)"). A last spark: "GONE." | WHITE at 20.85 |
| 20.85–24.95 | **W. Your seat** | Close on you: "BABIES?", "IMPOSSIBLE?" (you shrug), then a close-up punch on "WRONG!". The camera orbits behind you and rises to the NOW SERVING screen: "PLAN B / NATURE HAS ONE", "NATURE'S PLAN B". | DARK at 24.95 |
| 24.95–29.55 | **A. The aquarium tunnel** | Leonie glides overhead: "TRUE STORY: 2016", with a pinned "LEONIE" name tag. A girl and a visitor point. Three pups pop in ("+3 PUPS!"), then "0 DADS / NO MALE AT ALL". | WHITE at 29.55 |
| 29.55–33.88 | **D. The desert** | Low over the red rock: "NEW MEXICO", "ALL FEMALE / A WHOLE SPECIES". On "None." the lizards do push-ups: "0 MALES", "NONE." | DARK at 33.88 |
| 33.88–40.17 | **L. The lab** | The scientist by the clear box ("2022 / A REAL EXPERIMENT", "GENE-EDITED IN A LAB"). The screen shows one egg: "1 EGG. NO DAD.". Push in as the mouse grows ("SHE GREW UP!") and pups pop into the nest ("+ BABIES!"). | WHITE at 40.17 |
| 40.17–44.55 | **K. The island** | A slow drift onto the Komodo dragon ("THE TWIST", "KOMODO DRAGON", "NO DAD NEEDED"). Down low to the nest: the eggs crack, and the hatchlings scurry toward the camera, each one tagged "BOY". Then "100% BOYS". | WHITE at 44.55 |
| 44.55–47.2 | **W. Your number** | The screen dings "4,000,000,001". You jump up and wave ("HUG YOUR DAD!"), the comment prompt appears, and you POOF out on "tomorrow". Through the white flash you pop back onto your street with your coffee, frame 1 again, so the video loops. | loop |

## "Capture everything important"

Every key object is listed per beat in `build/lib/world.js` (`fc(...)`):
- **Street:** you, the men vanishing, your mug.
- **Waiting room:** you, the room, the screen.
- **Down there:** the planes, the empty cockpit, the board, the cells, the bucket, the city, the pole.
- **Animals:** the shark, the pups, the lizards, the mouse, the egg, the mouse pups, the dragon, the eggs, the hatchlings.

The frame-by-frame check (`render.js check`) ran on every 2nd frame (708 frames). It confirms each object is:
- inside the frame;
- not under the caption or title;
- not blocked by anything;
- not touched by the camera's near clip.

**Result: 0 problem frames.** The first pass had 170.

**Fixed in this pass:**
- **Focus points:** the plane, cockpit, board, screen and city points sat inside their own meshes and were moved onto visible surfaces. The aquarium tunnel ribs no longer count as blockers.
- **Planes:** the cockpit windows now sit on the nose surface, and the side windows wrap correctly.
- **Waiting room:** the NOW SERVING screen now faces the seats.
- **Shark:** its eyes and fins now sit on the body.
- **Lizards:** they stand on visible legs instead of sinking into the ground.
- **Close-ups:** the "WRONG!" close-up shows your face; your hand no longer covers it.
- **Lab and Komodo:** the camera follows the mouse as it grows. The hatchlings are bigger and run toward the camera, so they stay in the vertical frame.
- **The orbit after "WRONG!":** it peaked at 426°/s and now peaks at 161°/s.

**Notes:**
- Every fast turn outside the joins is now about 160°/s or slower. The turns listed at 8.9, 24.9, 29.5, 33.9 and 44.5 s are the joins themselves, hidden in the flash or dip.
- **The departures board says GATE 1–9:** there are no airline names or codes.
- **Facts:**
  - "19 in 20 pilots" and "97 in 100 electricians" are labelled with what they cover ("AIRLINE PILOTS", "IN THE US").
  - The shark, lizard, mouse and Komodo facts are the ones in `script.md`.
