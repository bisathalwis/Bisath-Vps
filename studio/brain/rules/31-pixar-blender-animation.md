# Pixar / Disney 3D Character Animation, Acting & Pro Film Editing Bible
*(Synthesized 1 Jan 2027 from deep research on Disney's 12 Principles, Richard Williams' Animator's Survival Kit, Pixar Blocking→Splining→Polish, Dr. Paul Ekman FACS acting, thriller editing grammar, and Blender 5.x Cycles GPU production!)*

---

## 1. Why Amateur 3D Animation Looks "Trash / Robotic" (Never Do These Again!)
- Linear or default auto-bezier transitions where torso, head, eyes, and hands ALL start and stop on the **exact same frame**.
- Dead symmetrical poses (both arms mirrored, both eyebrows identical, dead-center weight).
- Frozen "statue holds" where nothing breathes, blinks, or shifts.
- Eyes glued to the camera or moving *simultaneously* with the head.
- Mouth flapping symmetrically on every syllable with zero jaw lead or M/B/P closures.
- Cameras parked flat on a tripod or drifting at uniform speed with zero story motivation.
- Ignoring physical contact (feet sliding, hands missing props, bodies sinking through seats/doors).

---

## 2. The 12 Principles Applied to Hyper-Realistic 3D Characters (Pixar Workflow)
1. **Anticipation (3–8 frames before action):** Before grabbing a handle, turning, or swinging an escape punch, pull **opposite** first (inhale/lean back/drop elbow 4–6 frames), then accelerate cleanly into the strike!
2. **Timing & Spacing (Ease-In / Ease-Out):** Never uniform speed! Use steep F-curve slopes for snaps/impacts and flat plateau tangents for anticipation & settle.
3. **Slow-In / Slow-Out + Overshoot & Settle:** Every major limb swing, head turn, or camera whip slightly **overshoots** its target by `4–8%` and rebounds cleanly over `4–6 frames`.
4. **Overlapping Action & Offset Keys (Stagger by 2–5 frames!):**
   - **Rule:** Eyes lead (`t`) → Head follows (`+3 f`) → Neck/Chest (`+5 f`) → Shoulders (`+6 f`) → Elbow (`+8 f`) → Wrist/Fingers (`+10 f`) → Cloth/Hair drag (`+12 f`).
   - Staggered curves turn robotic puppets into living weight!
5. **Arcs:** Limbs, wrists, heads, and cameras NEVER travel in straight linear lines — always sculpt curved Bezier arcs in space.
6. **Weight & Balance (Hips Drive Everything!):** On any lean, brace, pull, or kick, shift the pelvis/hips laterally & vertically FIRST so center of gravity feels heavy and real.
7. **Staging & Clear Silhouette:** Every key frame must read instantly in **solid black silhouette** — keep hands/props separated from the torso edge so the viewer reads the verb in `0.2 s`!
8. **Secondary Action:** Breathing chest rise (`~0.28 Hz` calm, `~0.65 Hz` panicked!), subtle jaw clench, cloth ripple, hair bounce, trailing bubbles.
9. **Follow-Through:** When the arm slams the door handle or stops at the laminated glass, shoulders/head/shirt keep carrying forward slightly before recoiling!
10. **Exaggeration (Grounded Cinema Level):** Push fear, effort, and relief ~`15–25%` beyond flat reality so expressions pop on vertical phone screens without becoming goofy cartoons.
11. **Solid Pose (Strong Line of Action):** Curve the spine into a dynamic **C-curve** or **S-curve** — never straight vertical broomstick spines!
12. **Appeal & Moving Holds:** Never freeze 100% still! Even during a tense hold, keep subtle chest breathing, micro-eye drift, slight jaw shift, and gentle handheld camera breath.

---

## 3. FACS Facial Acting & Eye Performance (Pixar Standard)
- **Full-Face Emotions (AU combos):**
  - *Fear / Panic:* inner brows up (`AU1+2`) + upper lid wide (`AU5`) + lips stretched/jaw dropped (`AU20+26`).
  - *Effort / Strain:* brow furrow (`AU4`) + eyes squinted (`AU7`) + upper lip tight/grimace (`AU10+20`).
  - *Real Smile (Duchenne):* mouth corners up (`AU12`) **PLUS** cheeks lifted & outer-eye crow's-feet (`AU6`)!
- **Asymmetry (80/20 Rule):** ALWAYS drive left & right brows, mouth corners, and lids slightly unevenly (`±12–22%` offset and `1–2 frame` time stagger). Zero mirror faces!
- **Eye Saccades (1–2 frame darts):** Eyes do NOT smoothly glide! Snap pupils sharply in `1–2 frames` onto each new object (door handle → rising water → window switch → front glass → rear window → surface light!), holding steady between darts.
- **Purposeful Blinks:** Close fast (`2 frames`), reopen slower (`4–5 frames`), asymmetrically timed to cognitive resets/impacts — never robotic metronome blinks!
- **Jaw-First Lip Sync & Speech:** Drive dialogue rhythm primarily through the jaw, keep upper teeth fixed, ensure closed-lip contacts on **M / B / P** beats.

---

## 4. Pro Film & Thriller Editing Grammar
- **Match on Action:** Cut between exterior and interior **mid-motion** (e.g., mid-yank on door handle, mid-swing of the escape punch) so kinetic energy hides the cut!
- **J-Cuts & L-Cuts:** Lead tense SFX / water rush / glass crack `0.2–0.5 s` *before* the picture cut (`J-cut`), and trail breathing/piano across scene transitions (`L-cut`).
- **Accordion Thriller Pacing:** Compress routine transitions to `1.5–2.5 s`, stretch dread beats (`"Wait... check your glass!"` — tight macro + silence drop!), then **explode** into kinetic release (`tempered shatter → swim chase → sunlit surface gasp`).
- **180-Degree Line of Action:** Keep screen direction consistent (e.g., driver left, door left, rear exit left) so viewers NEVER get spatially confused inside fast cuts!
- **Shot Scale Progression:** Alternate **Wide (isolation/stakes)** → **Medium (physical action)** → **Close/Macro (emotion/clue)** → **Wide payoff** — never repeat two identical shot sizes back-to-back!
- **Dynamic Motivated Cameras:** Every camera move has a story job (dive off bridge, recoil with splash, creep tighter with dread, Dutch tilt `3–8°` under pressure, handheld tremor during struggle, smooth crane relief at surface).

---

## 5. Blender 5.x Cycles GPU Production Pipeline
- **Slotted Actions (`iter_action_fcurves` + `fcurve_ensure_for_datablock`)**: NEVER call legacy `action.fcurves` (removed in Blender 5.0!).
- **Compositor Node Group (`scene.compositing_node_group` + `NodeGroupOutput` + `interface.new_socket`)**: NEVER use legacy `scene.node_tree`!
- **Principled BSDF v2:**
  - *Skin:* `Subsurface Weight = 0.25–0.35`, `Subsurface Method = 'RANDOM_WALK'`, `Roughness = 0.42–0.55`, `Coat Weight = 0.08`, micro-pore bump.
  - *Car Paint:* deep clearcoat metallic (`Coat Weight = 1.0`, `Coat Roughness = 0.03`, `Metallic = 0.65`, `Roughness = 0.18`).
  - *Glass:* `Transmission Weight = 1.0`, `IOR = 1.45–1.50`, `Roughness = 0.01`, Light Paths `Transmission Bounces = 12+`, `Transparent Bounces = 20+`.
  - *Water:* `Transmission Weight = 0.96`, `IOR = 1.333`, animated wave displacement/Ocean modifier + turquoise Volume Absorption/Principled Volume (`Anisotropy = 0.55`, `Density = 0.015–0.035`).
  - *Fabric (Polo/Jeans):* `Sheen Weight = 0.65–0.85`, `Roughness = 0.85–0.92`, subtle procedural knit/twill bump + cloth ripple.
- **Color Management:** `AgX` (`Punchy` / `Medium High Contrast` look) + subtle Compositor Glare (`FOG_GLOW`) + **true Cycles Motion Blur (`shutter = 0.5`)** + **OpenImageDenoise (OIDN)**.
- **Local Verification → Colab GPU Render:** Render fast low-sample stills locally via `blender.exe --background` (`16–32 samples` CPU/GPU) to verify **every single beat visually** before running full **Colab T4/L4/A100 Cycles CUDA/OPTIX (`96–128 samples` + OIDN)**!
