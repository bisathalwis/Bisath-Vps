# What If Every Woman Disappeared? Camera path (Stage 3)

**The camera:** one continuous camera for 46.0 s, with no hard cuts.
- Three world changes are hidden inside white flashes (8.86, 24.62 and 43.55 s) while the camera keeps moving.
- The move is Hermite-smoothed, with motion blur and a small dutch tilt on most shots.
- There's a quick zoom punch on every story hit (VANISHED, FOUR BILLION, PIZZA, WRONG, NINE IN TEN, DEAD, SILENT, ZERO, LAMB, BAG, FOUR WEEKS, ICELAND, 1975, 90%, STOPPED, NO JOBS / COOKING / CHILDCARE, SWEETS, CRAYONS, SAUSAGES, LAW, PRESIDENT, THANK YOU).
- A small shake hits on POOF, WRONG, the stamp and the president.
- Times follow your approved voice (`build/events.json`, 45.96 s).

**The 3D world (all our own designs: no logos, no flags, no real people's likenesses):**
- **"You":** the host character, the same look as the look test, never changed.
- **Your street:** the mint-and-coral house, pastel bungalows, picket fences and a golden morning. The neighbours are Gran, a jogger, a woman at her mailbox, a woman with a watering can and two men.
- **The hospital:** a mint corridor with the nurses' station, the nursery window and a birth counter. At the end is a blue lab with a lamb asleep in a clear fluid bag. This is a stylised version of the real 2017 "biobag" experiment.
- **The island:** a made-up snowy island town with a square packed with women and placards, an office full of kids, a shop and the civic steps. No real buildings and no flags.

| Time | World | Camera move | Join out |
|---|---|---|---|
| 0.0–2.2 | **S. Your street** | Frame 1 is already moving under the title. You sip your coffee while Gran waves and a jogger runs past. On "vanished" (1.32) every woman POOFs into sparkles, your mug freezes and the neighbour's paper flies up. | (none) |
| 2.2–6.6 | **S. The empty street** | A wide swing over the empty street ("~4 BILLION / GONE. POOF."), then a push in on your worried face ("1 LIFETIME LEFT"). | (none) |
| 6.6–8.86 | **S. Pizza** | You grin as a pizza box pops onto your palm ("MORE PIZZA!"). Then a close-up on "WRONG!" as the pizza drops. | WHITE at 8.86 |
| 8.86–11.4 | **H. The corridor** | Out of the flash: the empty nurses' station with call lights blinking. A lone nurse sprints past behind you: "NURSES ON EARTH, ~9 IN 10 ARE WOMEN". | (none) |
| 11.4–14.3 | **H. Your phone** | Over your shoulder to your face as you check FAMILY: "Mum left / Sis left / Gran left", "0 online", "*crickets*". | (none) |
| 14.3–17.9 | **H. The nursery window** | You walk to the glass. The camera backs into the nurses' alcove so the whole counter fits: "BABIES BORN PER DAY 360,000" rolls down to a red 0 on "zero". | (none: a whip down the corridor) |
| 17.9–24.62 | **H. The lab** | The glass doors slide open, "PLAN B?". A lamb asleep in the bag: "REAL! 2017 EXPERIMENT", "4 WEEKS / THE RECORD". You turn to camera and shrug, "IMPOSSIBLE?", and the camera lifts. | WHITE at 24.62 |
| 24.62–29.9 | **I. Down through the clouds** | A falling dive through the clouds to the island ("ICELAND", "TRUE STORY", "FOR ONE DAY"), then down into the town square ("24 OCT 1975"). | (none) |
| 29.9–34.5 | **I. The square** | Over the crowd ("~90% OF ALL WOMEN"), then an orbit round to the steps to face the front row and their placards ("25,000 IN ONE SQUARE"). A checklist ticks off: NO JOBS, NO COOKING, NO CHILDCARE. | (none) |
| 34.5–37.2 | **I. The office** | Into the office: you at the typewriter with a kid drawing on your papers. Then a kid on the filing cabinet with a lollipop and a panicking dad ("SWEETS + CRAYONS"), and crayon drawings all over the wall. | (none: a whip into the shop) |
| 37.2–38.7 | **I. The shop** | Push in on the chilled case: the middle tray is empty, "SAUSAGES / SOLD OUT!" | (none) |
| 38.7–43.55 | **I. The civic steps** | The camera rises to the steps. The stamp slams down: "EQUAL RIGHTS / THE LAW, 1976". Ballots drop into the box: "1980 / FIRST ELECTED WOMAN PRESIDENT", then confetti and cheering. | WHITE at 43.55 |
| 43.55–46.0 | **S. Your street, today** | You text Mum "thank you" and see "Mum is typing...". The women sparkle back in and the comment prompt "WHAT SHOULD WE TRY NEXT?" appears. The camera settles into frame 1, so the video loops. | loop |

## "Capture everything important"

Every key object is listed per beat in `build/lib/world.js` (`fc(...)`):
- **Street:** you, the women, the empty street, your face, the pizza and WRONG.
- **Hospital:** the empty station, the lone nurse, you with your phone, the empty nursery, the birth counter, the lamb and you.
- **Island:** the island, the town, the crowd, the front row, you at work, the kids, the crayon wall, the empty sausage tray, the law and the ballot box.
- **The end:** you with your phone, and you.

The frame-by-frame check (`render.js check`) ran on every 2nd frame (690 frames). It confirms each object is:
- inside the frame;
- not under the caption or title;
- not blocked by anything;
- not touched by the camera's near clip.

**Result: 0 problem frames.**

**Fixed in this pass:**
- The camera no longer passes through your head at the nursery and in the lab.
- The lone nurse is no longer hidden behind you.
- The birth counter now fits in frame; it used to be cut off.
- The phone cards are smaller and higher, so your face stays clear.
- The pizza no longer covers your face.
- The crowd is now seen from above.
- The office gained a wooden floor and the shop a tiled one. The office cast was regrouped along the camera's line, because the old layout was wider than the vertical frame.
- The lab glare was toned down.
- The 180° swing at 30.8 s is now an orbit; it peaked at 433°/s and now peaks at 165°/s.
- The camera no longer clips the corridor wall as it leaves the alcove.

**Notes:**
- The fastest turns outside the joins are about 270°/s, in the deliberate whips into the shop (37.1 s) and down the corridor (17.9 s). Every other move is slower.
- You move from the nursery window to the lab at 17.95 s, while the camera is whipping away and you are out of frame.
