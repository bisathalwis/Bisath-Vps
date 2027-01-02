---
name: directing-3d-films
description: Use when planning, blocking, animating, lighting, editing, or auditing any 3D animated video, short film, survival thriller, or explainer in HyperFrames, Three.js, or Blender, or when a rendered 3D video looks stiff, toy-like, blocked by geometry, or physically unrealistic.
---

# Directing & Animating 3D Films

## Overview

Direct 3D scenes like a live-action cinematographer, physical-effects TD, and lead character animator — never like a coder placing primitives in front of an orbit camera. Every spoken noun or verb requires an **unobstructed camera line-of-sight** to the acting body part and hero prop, driven by **continuous Newtonian physics**, **biomechanical overlap**, and **diegetic visual cause-and-effect**.

**Violating the letter of these rules is violating the spirit of these rules.**

## 1. World Geography & Asset-Logic Gate (Before Scene Code)

Verify physical and narrative logic at `t = 0` before animating:

1. **Enclosure & Prop Logic:** Match asset topology to story stakes (a trapped-cabin story requires a closed roof, pillars, and working window meshes — never an open convertible; a flood requires a visible rising interior water surface + meniscus).
2. **Travel Axis vs. Architecture:** Vehicles travel **along** the long axis of a road/bridge (`length >> width`), losing control at a **25°–40° diagonal yaw** into barriers — never driving perpendicular widthwise across a narrow road strip like a conveyor belt.
3. **Zero Pre-Impact Intersection:** At `t = 0`, assert hero bounding boxes do not intersect barriers, floors, roofs, or props. Seated characters must fit inside cabin bounds (`headTop < roofInnerY`, `footBottom > floorY`).
4. **Grounded Set Dressing:** Sample terrain height `terrainY(x, z)` for every instanced rock, tree, and plant (`y = terrainY(x, z) - embedDepth`). Clamp underwater flora strictly below water (`bladeTopY < waterY - 0.08`) so kelp/weeds never poke into the sky or float like UFOs.

## 2. Shot Blocking & Unobstructed Line-of-Sight Contract

Every **1.5–3.5 s** beat must satisfy all four fields before rendering:

| Required Beat Field | Contract |
|---|---|
| **`spoken_verb_target`** | Exact 3D world point of the active prop/hand (e.g. `doorLatchWorld`, `buckleWorld`, `windowCornerWorld`). |
| **`enclosure_camera_rule`** | **Inside action = Inside camera.** When the action happens inside a cabin/room (pulling latch, unbuckling belt, hitting switch, water rising up chest, striking glass corner), place the camera **inside the enclosure** (over-the-shoulder, macro insert, dashboard reverse, or 1st-person POV; set `camera.near = 0.03–0.05` and clip/hide only the behind-lens panel if tight) — **never** 2–3 m outside staring at a front fender, tire tread, A-pillar, or side mirror. |
| **`los_raycast_clear`** | Raycast from `camera.position` to `spoken_verb_target` must hit **zero** opaque body panels, tires, pillars, or steering-wheel rims; target screen box must fill **>= 12% of frame** inside the safe zone (`y: 18%..68%`). |
| **`scale_rotation`** | Alternate shot scales across cuts: **Wide Geography → Tight Medium Reaction → Macro Mechanical Insert → 1st-Person POV**. Never repeat two exterior side-fender angles back-to-back. |

### Reference Gate Pattern (Three.js / HyperFrames)

```js
// Run across every beat midpoint before rendering full video:
function assertLineOfSight(camera, targetW, occluders, label) {
  const dir = targetW.clone().sub(camera.position);
  const dist = dir.length();
  raycaster.set(camera.position, dir.normalize());
  raycaster.far = dist - 0.08;
  const hit = raycaster.intersectObjects(occluders, true)
    .find((h) => !h.object.material?.transparent || h.object.material.opacity > 0.35);
  if (hit) throw new Error(`[LOS BLOCKED] ${label} hidden by ${hit.object.name} at d=${hit.distance.toFixed(2)}m`);
}
```

## 3. Newtonian Physics & Hydrodynamics

1. **Barrier & Rigid-Body Collisions:** Broken rails/debris inherit a **fraction (`0.4–0.75×`)** of the impacting body's velocity vector plus outward impulse and gravity — debris **never** flies ahead faster than the impacting bumper or skewers cleanly through spinning tires.
2. **Wheel, Prop & Cutaway Kinematics:** Spin wheels by distance traveled (`dTheta = -v * dt / wheelRadius`), drop suspension on airborne launch, damp wheel spin via water drag after splashdown, and keep cutaway props at true physical scale relative to surrounding anatomy/machinery (never oversized blocks).
3. **Water Impact Slap (`F_drag ~ v²`):** Hitting water violently decelerates the nose (`vz *= exp(-dt * 3.2)`), creates a brief slap pitch impulse before engine weight tips the nose down, throws a **dense white splash collar/sheet** wrapping the hood + expanding radial surface ring (never sparse polka-dot snow spheres over flat mirror water), and floods **visible rising water inside the cabin** with a sloshing meniscus line across the seats, chest, and lens.
4. **Glass Failure Physics:**
   - *Laminated:* localized impact star + concentric spiderweb cracks in the PVB interlayer; tool **rebounds** sharply.
   - *Tempered:* instant full-pane disappearance + **300+ small (`1.5–3.5 cm`) tumbling irregular facets** bursting outward from the exact strike corner with water-drag deceleration (never giant 20 cm flat white pizza boxes).

## 4. Biomechanical Acting & Water Physiology

1. **Anticipation → Strike → Recoil:** Every physical effort needs **6–10 frames of opposite wind-up**, **2–4 frames of peak acceleration**, and **6–12 frames of damped recoil/strain** (e.g., yanking a pinned door: lean back pulling with both hands, shoulders heave, latch pivots 15°, door stops dead, torso rebounds).
2. **Kinematic Chain Lag & Committed Eyeline:** Eyes lock onto the active target `2–4f` before the head turns; pelvis/chest lead shoulder by `3–5f`; shoulder leads wrist by `3f`. Commit full `75°–90°` torso/pelvis turns on physical actions — never freeze the torso or stare dead at the lens while IK moves the hands.
3. **Submerged & Surfacing Physiology:**
   - *Underwater / Flooded:* Seal mouth (`jawOpen = 0`, `mouthClose = 0.95`), puff cheeks (`cheekPuff = 0.75–0.9`), widen strained eyes, emit tiny nose bubble puffs, and align body **horizontally/diagonally into drag** with full alternating reach-pull arm strokes and flutter kicks (never plank stiffly or leap vertically in mid-air).
   - *Treading Water at Surface:* Keep shoulders **at** the waterline (`neckY ~ waterY + 0.14`), **hunch chest slightly forward**, heave breath (`jawOpen` gasp → wipe face/glasses → nod), and **scull forearms horizontally below the surface (`handY < waterY - 0.12`)** with radiating water ripples — **never** stand upright waist-deep with arms out in a 45° dry-land A-pose!

## 5. Editorial Rhythm & Diegetic Visuals

- **Cut on Action Peaks (1.5–3.5 s average):** Cut *mid-motion* (interior fist swinging toward bottom corner → cut on impact frame to exterior macro tempered pane exploding). Never hold one camera angle > 4.0 s.
- **Show, Don't Paste HUD Cards:** Ban permanent corner PowerPoint boxes (`POWER ON`, `PINNED SHUT`, `SURFACE ALIVE`). Show stakes **diegetically in 3D**: glowing dashboard gauges shorting out dark, outside water visibly pinning the flexing door seam while interior water climbs up the character's chin, red buckle clicking free in macro close-up. Keep text strictly to burned-in voice captions (`2–3 words`, high-contrast stroke, inside platform safe zone).

## 6. Mandatory Full-Timeline Audit Gate

Before declaring any render complete:

1. Extract **100% of seconds (`1 fps` contact sheet, zero skipped seconds)** from the **final encoded MP4** plus a **`5 fps` strip across every crash/shatter/cut**.
2. Inspect every tile in order. If **any** second shows a blocked action verb, fender/tire filling the frame during interior dialogue, dry cabin during a flood line, pre-crash clipping, floating rocks/kelp, or > 1.5 s of held A-pose, **fix the scene and re-render** before reporting back.

## Rationalizations to Reject

| Excuse | Reality |
|---|---|
| "12 keyframe snapshots looked great, ready to deliver." | Glitches hide between cherry-picked timestamps (`t=0` rail clip, `22–25s` empty mirror shot). Audit **every single second (1 fps)** of the rendered MP4. |
| "I set `handTargets` to the door handle / switch, so it's animated." | If the camera is outside behind a blue fender and tire (or torso is frozen), the viewer sees **nothing**. Move the camera inside the cabin (`camera.near = 0.03`) with clear raycast LOS and full torso anticipation/recoil. |
| "The car moves across the bridge and drops into water — good enough." | Driving perpendicular across a narrow lane with unbent rails skewering tires breaks suspension of disbelief in Frame 1. Use diagonal loss-of-control + real ballistic/hydrodynamic drag. |
| "He's moving his arms slightly at the end while treading water." | Standing vertical chest-deep with arms at 45° is a T/A-pose statue. Submerge shoulders to waterline and scull hands underwater. |
| "The top-left HUD card explains that water pins the door." | Labels are a crutch for missing visuals. Show the hand straining on the handle inside while dark turbulent water presses up the glass outside. |

## Red Flags — STOP and Re-Block

- Camera stays > 2 m outside an enclosed vehicle/room for consecutive dialogue lines about interior actions
- Tire tread, fender, A-pillar, or steering wheel covers > 25% of frame during character acting
- Any "flooding" or "sinking" interior shot has no visible interior water plane/meniscus climbing the character
- Character stands vertical in water with elbows/hands above the surface in symmetric 45° A-pose
- Debris/guardrails travel faster than the colliding vehicle or intersect wheels at `t = 0`
- Permanent UI status cards sit in the corner instead of diegetic 3D props showing the state change
- Reporting a render complete without inspecting a full `1 fps` sheet of the final MP4
