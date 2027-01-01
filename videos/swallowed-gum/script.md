# Swallowed Gum: The 7-Year Lie (Episode 32 — Stage 1, Upgraded with Rule 26)

**Status:** Stage 1 — waiting for your approval + recording  
**Channel or personal?** *(Rule 14 — please confirm!)*  
**Target length:** **128 words (~38–42 s)** at ~3.1–3.4 words/s  
**One-line story:** You accidentally swallow bubblegum, panic over the "7-year" myth, and ride straight down your own digestive tract to watch muscle waves push it safely out—unless you swallow a whole pack.  
**Story shape:** Journey + Myth-Bust (modern cozy kitchen → macro X-ray digestive tract → dramatic blockage warning → kitchen loop).  
**Swap test vs last 3 episodes:**
- Ep 29 (*Pineapple Bite*): enzyme attack on tongue (body shock).
- Ep 30 (*Shower Knob*): hot vs cold knob showdown (temperature duel).
- Ep 31 (*Knuckle Crack*): Dr. Unger 60-year trial (true story + X-ray joints).
- **Ep 32 (*Swallowed Gum*):** **Journey + peristalsis chase** (spaced 9 episodes after Ep 23 *Watermelon*). Zero repeated setting, prop, or plot shape.

**Anchor hero prop (*Scrambled / UMBRELLA* rule):** **One glossy neon-pink chewed bubblegum sphere** — visible on Frame 1, tracked through stomach acid, squeezed down the gut, and contrasted with a towering mass of stuck gum in the 1998 *Pediatrics* rare-case warning.  
**Unspoken visual Easter egg:** On the kitchen counter calendar/note behind the host: **`DAY 2,555`** (7 years!) with a giant subtle red **X** — or refrigerator magnet clock stuck at **`7:00`**.

---

## 1. Live Demand Check (Uplika `search_youtube_videos`, 1 Jan 2027)

Query: `"swallowed gum 7 years"` (Shorts, past year, US, sorted by views — quota 7/300):

| # | Channel | Views | Subs | Views/Subs | Len | Title |
|---:|---|---:|---:|---:|---:|---|
| 1 | Zeck Felms | 2,047,863 | 1,340,000 | 1.5× | 23s | *Why You Should NEVER Swallow Your Gum 😱* |
| 2 | NeNasıl | 1,460,348 | 2,050 | **712.4×** | 31s | *Sakız Yutarsan Ne Olur? 😱* |
| 3 | Myth Buster | 1,454,632 | 135,000 | **10.8×** | 46s | *Does Swallowed Gum Really Stay There for 7 Years!!* |
| 4 | BODY IN 30 | 614,167 | 3,560 | **172.5×** | 30s | *What REALLY Happens If You Swallow Gum?* |
| 5 | WonderBurrow | 185,063 | 235 | **787.5×** | 34s | *Mole Swallowed His Gum. Is It Stuck for 7 Years?* |
| 6 | Wondr | 55,039 | 65 | **846.8×** | 16s | *Does Swallowed Gum Stay in Your Stomach for 7 Years?!* |

**Four Hook Tests (Rule 16):**
1. **Event, not plan:** PASS — you accidentally gulp the gum right on Frame 1.
2. **About the viewer:** PASS — almost everyone heard the 7-year threat as a kid.
3. **Half-know the answer:** PASS — people know "probably not 7 years", *not* why acid fails yet it still leaves.
4. **Mind changes:** PASS — reveals the real 1998 pediatric blockage condition (habitual wads / coins), not one piece.

---

## 2. Beat-by-Beat Script + Rule 26 Cinematic Shot Plan (`lib/cinema36.js`)

*(Every beat ≤ 3.5 s — ZERO 8–10 s dead holds. Color script shifts via `makeStoryColorScript`: warm panic kitchen → cool X-ray peel → vivid burgundy/amber acid → deep teal peristalsis → harsh crimson warning → crisp sunny kitchen loop.)*

| Key | ~Time | Scale | Spoken Line | Cinematic Visual & `cinema36.js` / `zack.js` Tech |
|---|---:|---|---|---|
| `n0` | 0.0s | Close | "You just swallowed your gum... and your brain screams, seven years!" | **Frame-1 shock (readable muted):** Host mid-gulp, bright **pink gum** hero visible in open mouth/throat pulse! `focalPunch` (46°→70° panic lens) + glowing `7 YRS` calendar note in background. |
| `n1` | 3.4s | Wide | "Every teacher swore it glues to your stomach until next decade." | Quick whip to `parallaxFrame` low-angle cozy kitchen; holographic mini gum-clock flashes **`2034`** over silhouette shadow (`makeChiaroscuroPool`). |
| `n2` | 6.8s | Close | "Relax. That's completely fake!" | `deadpanSnap` lock-on to host smirking deadpan; `2034` stamp shatters clean; **color script flips** cool cyan → bright clarity. |
| `n3` | 9.0s | Macro | "Follow the piece down right now!" | **`ghostPeel`** turns host's torso into crisp translucent blueprint glass → **`macroDive`** straight down the trachea/esophagus following the glowing pink gum sphere! |
| `n4` | 11.8s | Macro | "Stomach acid splashes it—and strips the sugar and flavor in minutes." | Smooth closed organic stomach cavern (`makeLatheVessel` + wet `makeOrganicSSSMat` — zero PVC pipes!). Golden swirling `makeAirflowRibbon` acid streams dissolve glowing sugar crystals off the pink gum! |
| `n5` | 15.8s | Macro | "The chewy rubber base? Acid can't touch a single bit." | **`rackFocus`** from bubbling acid splash onto the untouched shiny pink rubber core; `makeHighlightOutline` pulses crisp white/gold rim around the gum. |
| `n6` | 18.8s | Medium | "Wait... if nothing digests it, why isn't it stuck forever?!" | **`dollyZoom`** (Hitchcock Vertigo!) on the floating gum as stomach walls stretch back in suspense + subtle `impactShake`. |
| `n7` | 22.0s | Close | "Because your gut doesn't wait around to melt it!" | **`drawPhysicalWipe`** (muscular valve sweeps across lens) straight into the winding sculpted small intestine! |
| `n8` | 24.6s | Macro | "Strong muscle waves called peristalsis squeeze it right down the tunnel." | **`makePulseTube`** + animated `makeAirflowRibbon` contraction rings rippling behind the pink gum, propelling it forward rhythmically (paired with `makeFlowArrow`). |
| `n9` | 28.4s | Wide | "Right beside corn skins and seeds—usually out in just a few days!" | `explodedView` peel of translucent gut wall revealing corn kernels & seeds surfing the *exact same wave* cleanly beside the gum; upbeat color-script lift! |
| `n10` | 32.2s | Close | "Swallow tons of wads—or coins—habitually? Doctors found rare blockages." | **Color script drops** dark crimson chiaroscuro (`makeChiaroscuroPool`): multiple pink wads jam inside a narrow pediatric tube silhouette (subtle clinical label: `1998 PEDIATRICS`). |
| `n11` | 36.2s | Close | "One accidental piece? Totally harmless!" | Crisp zoom back to single glossy pink gum smoothly gliding free into warm daylight rim. |
| `n12` | 38.6s | Medium | "Be honest—how many pieces did you swallow as a kid? Comment below!" | Smooth pull-out to cozy modern kitchen; host raises fingers counting with cheeky grin (`actBeat` + `snapExpr`). |
| `n13` | 41.6s | Close | "Like if an adult scared you too... the second—" *(loops into `n0`)* | Host reaches to toss a fresh pink piece upward, catches it mid-gulp match-cut back onto Frame 1! |

**Beat QA (`validateShotBeatSheet` preview):** 14 beats / 42.5 s → max gap **4.0 s**, 4 distinct scales (`wide`, `medium`, `close`, `macro`), 100% continuous visual motion!

---

## 3. Copy-Paste Voice-Over Script

### Option A — Plain (Safest — zero risk of TTS reading tags aloud)
```text
You just swallowed your gum... and your brain screams, seven years!
Every teacher swore it glues to your stomach until next decade.
Relax. That's completely fake!
Follow the piece down right now!
Stomach acid splashes it, and strips the sugar and flavor in minutes.
The chewy rubber base? Acid can't touch a single bit.
Wait... if nothing digests it, why isn't it stuck forever?!
Because your gut doesn't wait around to melt it!
Strong muscle waves called peristalsis squeeze it right down the tunnel.
Right beside corn skins and seeds, usually out in just a few days!
Swallow tons of wads, or coins, habitually? Doctors found rare blockages.
One accidental piece? Totally harmless!
Be honest, how many pieces did you swallow as a kid? Comment below!
Like if an adult scared you too... the second you swallowed your gum!
```

### Option B — Eleven v3 Audio Tags (`[...]`, for ElevenLabs v3 only)
*(Note: keep your Google AI Studio / Rasalgethi recording clean & dry; if using Eleven v3 instead, it parses `[square brackets]`, never `<angle brackets>`.)*
```text
[panicked] You just swallowed your gum... and your brain screams, seven years!
[dramatic] Every teacher swore it glues to your stomach until next decade.
[amused] Relax. That's completely fake!
[excited] Follow the piece down right now!
[curious] Stomach acid splashes it, and strips the sugar and flavor in minutes.
[intrigued] The chewy rubber base? Acid can't touch a single bit.
[surprised] Wait... if nothing digests it, why isn't it stuck forever?!
[confident] Because your gut doesn't wait around to melt it!
[playful] Strong muscle waves called peristalsis squeeze it right down the tunnel.
[relieved] Right beside corn skins and seeds, usually out in just a few days!
[serious] Swallow tons of wads, or coins, habitually? Doctors found rare blockages.
[grinning] One accidental piece? Totally harmless!
[curious] Be honest, how many pieces did you swallow as a kid? Comment below!
[smug] Like if an adult scared you too... the second you swallowed your gum!
```

*Recording tip:* Make line 1 (**"You just swallowed your gum... and your brain screams, seven years!"**) the **most energetic and panicked** line of the whole take. Leave natural breath pauses at periods.

---

## 4. Packaging Ideas (Draft)
- **Title:** `Swallowed Gum: The 7-Year Lie 🫧` (alt: `What Actually Happens When You Swallow Gum?`)
- **Pinned comment:** `Team NEVER swallowed a piece vs Team swallowed HALF the pack as a kid — drop your count below 👇`

---

## 5. Facts & Sources (Verified 1 Jan 2027)
1. **Does NOT stay 7 years; passes in a few days:** Mayo Clinic (*"Swallowing gum: Is it harmful?"*) — human digestive enzymes cannot digest synthetic gum base, so the body moves it through normally via peristalsis like other indigestible matter (corn kernels, seeds), exiting usually within **a few days**.
2. **Rare blockages (1998 *Pediatrics* report):** Milov DE, Andres JM, Erhart NA, Bailey DJ (*Pediatrics*, Aug 1998, PubMed PMID `9685455`) — documented **3 rare pediatric cases** of esophageal/intestinal obstruction (bezoars) linked to **habitual swallowing of large quantities of gum** or gum combined with **coins**.
3. **Sources:** [Mayo Clinic](https://www.mayoclinic.org/digestive-system/expert-answers/faq-20058446), [Nemours KidsHealth](https://kidshealth.org/en/kids/gum.html), [Milov et al. *Pediatrics* 1998 (PubMed)](https://pubmed.ncbi.nlm.nih.gov/9685455/).
