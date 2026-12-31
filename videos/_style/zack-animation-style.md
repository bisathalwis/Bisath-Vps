# Zack D. Films-Style Animation & Storytelling Guide

**Created:** 31 Dec 2026 — grounded in direct visual inspection of Zack D. Films' **#1–#4 most popular Shorts** (`@zackdfilms/shorts`, 30.1M subscribers) + Uplika live search + Blender/3D technique breakdown.

> **Originality rule (House Rules §8 & §17):** We copy the **craft** (camera energy, visual clarity, SSS/Fresnel shaders, cutaway flow, pacing, beat tension) — **never** Zack's scripts, phrasing, branding, or specific visuals. Our HD host (`makeHostHD`), modern minimalist cozy house aesthetic (Rule 22), 11 cinematic words (Rule 21), and real ray-parity `contact()` gate (Rule 20) stay 100% ours.

---

## 1. What We Actually Observed (Top 4 Shorts)

| # | Video | Views | Likes / Comments | Length | Key Visual & Structural Craft |
|---|---|---:|---:|---:|---|
| 1 | *How Stitches Work 😯* (`ttuKeS5k4Uo`) | **256M** | 7.6M / 25K | 31 s | Bright cyan studio gradient; immediate wound + needle on Frame 1; continuous match-scaled push-ins → sub-mm tissue healing → smooth pull-back reveal. Wet glossy tissue vs matte skin pores. |
| 2 | *How Splinters Get Unstuck 😲* (`yGw0nhlUtkQ`) | **217M** | 5.3M / 18K | 30 s | Hand → elevated macro skin/tweezers → crimson sub-dermal cutaway with **glowing white directional pressure arrows** and luminous pus droplets → swollen bump expulsion climax. |
| 3 | *The Reason The McFlurry Spoon Looks Weird 😮* (`rRAmNz6G3Tk`) | **167M** | 5.3M / 20K | 23 s | Mystery prop Frame 1 → failed attempt gag → clean studio 3D cutaway whisk comparison → real mechanical payoff. Fast 4–6 s beat leaps. |
| 4 | *How Long Are Your Blood Vessels? 🤔* (`c5G_25dhoeU`) | **158M** | 6.1M / 70K | 38 s | Shocked 3D man with red vascular mesh peeling smoothly out on Frame 1 → pant cuff close-up → aerial map flyover → **Earth orbital pull-back payoff** (red coils wrapped around Earth 2–4×). |

**Live Uplika check (`search_youtube_videos`, `"Zack D Films"` Shorts):** top recent videos also cluster at **28–48 s** (*Trapped On A Trapeze* 90M/48s, *Cut A Watermelon* 80M/30s, *Toucan Artificial Beak* 78M/38s, *Cookiecutter Sharks* 63M/28s, *Doberman Ears* 61M/32s) — **sweet spot: 28–42 seconds**, zero filler.

---

## 2. The 5 Pillars Mapped Into Our Studio Engine (`studio/template/lib/zack.js`)

### A. Camera Choreography (Never Static, Relentless Momentum)
- **Macro-to-Micro Dive:** `macroDive(t, t0, t1, outerPos, innerPos, outerLook, innerLook)` — logarithmic smooth push-in from full body/room straight inside skin/object/prop.
- **Crash Zoom (Shock Beat):** `crashZoom(t, t0, dur, fovFrom, fovTo)` — 3–5 frame focal-length snap with damped overshoot on big reveals or twist words.
- **Orbit Reveal:** `orbitReveal(t, t0, t1, center, opts)` — curved orbital dolly keeping parallax alive around the hero.
- **Scale-Jump Pull-Back Payoff:** `scalePullback(...)` — dramatic pull-back proving scale (body → room → map → planet).
- **Non-mutating spline:** `camSpline(keys, t)` — C1 smooth Hermite/Catmull-Rom paths + `impactShake(t, hits)`.
- **Live razor-sharp focus:** `applyFocus(camera, focusTarget)` every single frame (Rule 20).

### B. Transitions (Seamless Spatial Continuity)
- **Preferred in our engine:** pure physical camera fly-through (`kind: 'portal'` in `JOINS`, splits `camSmooth` so cameras never blend across far-apart worlds without fake black cuts!).
- **Cutaway Peel / Cross-Section Reveal:** `applyCutaway(mat, { axis, edgeColor })` smoothly slices open solid skin/walls/pipes with a subtle glowing cut rim.
- **Match-scaled zoom-in:** dive straight into the prop/dial/skin opening at the end of Scene A and pull out inside Scene B.

### C. "Pixar Meets Medical Textbook" Shaders & Lighting
- **Clean studio gradient dome:** `makeStudioDome({ mode: 'day' | 'bio' | 'dark' | 'space' })` — crisp cyan-blue studio stage for bright explainers, deep burgundy/indigo for macro anatomy, orbital black for scale payoffs. (Modern cozy house rooms still follow **Rule 22**!)
- **Fresnel / Layer-Weight Edge Glow:** `makeFresnelGlowMat(...)` — signature rim glow on organs, X-ray shells, vessels, and energy (with `pow(max(..., 0.0))` safety clamp!).
- **Wet Organic SSS:** `makeOrganicSSSMat(...)` — glossy wet internal tissue/organs contrasting matte cloth, skin pores, and architectural plaster.
- **High-Key 3-Point Studio Rig:** `makeStageLights(parent, { mode: 'studio' | 'macro', shadowSize: 4096 })` — big key + cool rim backlight separating hero silhouettes cleanly on phone screens + lower ambient fill so shadows stay rich.

### D. Character Acting & Tactile Soft-Body Physics
- **Weighted Anticipation → Action → Overshoot → Settle:** `actBeat(t, t0, opts)` in `lib/alive.js` — never linear robotic moves.
- **Snappy Expression Switches:** `snapExpr(list, t, { snapDur: 0.10 })` — 3-frame hit into wide-eyed shock, grimace, or smirk.
- **Eyeline-Leads-Head:** `eyelineLead(t, targetFn, { lead: 0.12 })` — eyes lock onto the prop/danger ~120 ms *before* head and arms turn.
- **Soft-Body & Diagram Props:**
  - `makeFlowArrow(...)` — glowing crisp white 3D pressure/force arrows showing *why* physics happens without a wall of text.
  - `makePulseTube(curve, ...)` — anatomical tube with traveling peristalsis wave and live dilation/constriction.
  - `makeSwellingBump(...)` — procedural tissue inflammation/swelling mound.

### E. Storytelling Cadence (The 10-Beat Arc, Zero Fluff)
Aim for **28–42 s**, deadpan/calm clear narration contrasting dramatic visuals (using the creator's own voice — never cloned/TTS, Rule 4):
1. **0–2 s — Instant Visual Hook (mid-action):** bizarre/curious event already happening on Frame 1, readable with sound off. Zero intro!
2. **Immediate Action:** push-in or interact with the object.
3. **First Complication:** something goes wrong or surprises.
4. **Internal / Macro Cutaway:** dive inside where a real camera can't go.
5. **Visual Proof (arrows/physics):** show *why* with glowing arrows, dilation, pressure, or soft-body motion.
6. **Escalation:** things worsen/accelerate every 2–3 s.
7. **Climax / Twist:** unexpected true fact (`~70%` mark) with crash zoom + impact micro-shake.
8. **Scale Payoff:** pull back or show the "Aha!" screenshot frame that earns likes.
9. **Debate / Resolution:** sharp comment-debate angle (Rule 19) or clean myth-bust.
10. **Hard Stop / Loop:** immediate loop back to Frame 1 — zero drawn-out outro.

## 3. Captions Note
- **Default in our studio:** top-band bold white/yellow captions (`H * 0.18`, **Rule 20**) strictly above the host's face.
- **Optional Zack-style lower-center captions:** `main.film.js` now reads `W0.captionY` (default `0.18` top; pass `captionY: 0.72` in `world.js` ONLY if the creator explicitly wants lower-center captions like *How Splinters Get Unstuck* / *Blood Vessels* for an anatomy-only shot!).
