# Camera path: What If I Cloned Myself to Do My Homework? (episode 14)

The camera is one continuous flow, with no hard cuts. Every jump between places hides inside a **whip** smear (a motion-blur pan) or one **white flash**. All times are voice times (`build/audio/vo/events.json`, 42.04 s). The camera keys and joins live in `build/lib/world.js`.

**Sets**
- **L:** the bright cartoon lab-room (desk, homework tower, console, CLONE-O-MATIC pod, height chart, fingerprint monitor).
- **S:** a farm (the 1996 sheep).
- **C:** inside view (cells, a bubble, the DNA helix, the MEMORIES box).
- **G:** a garden (the two cats).

| Time (s) | Join in | Shot | Move |
|---|---|---|---|
| 0.00 | (loop) | You at the console, swab over the funnel; title on frame 1 | Slow push in; the swab drops (0.55) and lands (0.95); the pod lights up |
| 3.60 | — | "Genius." | Snap zoom onto your face |
| 4.40 | whip | Two-shot: a see-through second you fades in | Drift |
| 5.32 | whip | The homework tower splits in half | Push in |
| 6.26 | whip | You, smug, chip "2 × ME = ½ WORK" | Push in |
| 7.20 | whip | Farm: the sheep, 1996 tag, a hop at 8.97 | Slow push in |
| 9.50 | whip | The console: the progress bar fills, Ding! +9 MONTHS | Push in |
| 10.75 | whip | The pod: the door slides up in slow-mo (world 0.35× from 11.9 to 13.2), baby you waves | Low push in |
| 13.62 | whip | THE reaction: your face | Close |
| 14.18 | whip | Inside: one cell → 2 → 4 → 8, then a bubble with baby you | Push in |
| 18.55 | whip | The height chart: you and baby you, age bars | Slow push in |
| 20.95 | whip | The desk: baby you on the desk, you point at the book | Push in |
| 23.50 | whip | Inside: the DNA helix and the MEMORIES box ("EMPTY") | Push in |
| 25.75 | whip | Baby you eats the homework | Push in from the left |
| 28.90 | — | "...Genius." you, deadpan | Ease out |
| 29.65 | white flash | The garden: two cats, signs pop, the clone cat looks smug | Push in, pull back at 32.9 |
| 34.93 | whip | The fingerprint monitor: ME ≠ BABY ME, NO MATCH | Push in |
| 36.68 | whip | You and baby you side by side, both shrug, "TWIN (DELAYED)" | Slow push in |
| 39.62 | whip | Back at the console with a fresh swab, CTA | Push in |
| 41.90 | whip | Loop to frame 1 | — |

**Checks (this version)**
- **Focus and contact:** `node render.js check` on frames 0–1260, every 2nd frame: 0 problem frames of 631. No character sinks into or floats over anything (baby you on the desk, in the pod and in the bubble included).
- **Negative test:** with characters pushed 4.5 cm into the floor on purpose (`PP='{"sink":-0.045}'`), 7/7 test frames were caught.
- **Pace:** `pace_check.py` gives 68 changes over 42.04 s, 1.62 per second; the longest gap is 1.23 s.
