"""
Pixar / Disney 3D Character Animation & Pro Editing Library for Blender 5.x
Enforces ALL 4 Senior TD Rules:
  - Safe Blender 5.0+ Slotted Actions / Layered F-Curves helpers (no deprecated action.fcurves!)
  - Strict BEZIER eased handles on ALL keyframes (zero LINEAR interpolation anywhere!)
  - Biomechanical lag offsets: pelvis/hips (+0f) -> spine (+3-5f) -> neck/clav (+7f) -> head/arms (+8-13f)
  - Anticipation -> Acceleration -> Overshoot -> Settle keyframing
  - Continuous secondary motion: chest/shoulder breathing + hip weight shifts + micro head-nods!
  - Asymmetric 80/20 FACS facial acting presets (Duchenne smile, panic, strain, shock, relief)
  - Purposeful asymmetric blinks (2 f close, 4-5 f reopen) & 1-2 f eye saccades
  - Organic handheld camera NOISE modifiers on camera rig Empties!
"""
import math
import bpy
from mathutils import Euler, Vector

def iter_action_fcurves(action):
    """Cross-version F-curve iterator for Blender 4.x and 5.x+ Slotted Actions."""
    if action is None:
        return
    fcurves = getattr(action, "fcurves", None)
    if fcurves is not None:
        for fc in fcurves:
            yield fc
        return
    for layer in getattr(action, "layers", []):
        for strip in getattr(layer, "strips", []):
            for cb in getattr(strip, "channelbags", []):
                for fc in getattr(cb, "fcurves", []):
                    yield fc

def smooth_all_action_curves(action, interp="BEZIER"):
    """NEVER use LINEAR interpolation — force smooth BEZIER eased in/out handles on every keyframe!"""
    for fc in iter_action_fcurves(action):
        for kp in fc.keyframe_points:
            kp.interpolation = interp
            kp.handle_left_type = "AUTO_CLAMPED"
            kp.handle_right_type = "AUTO_CLAMPED"
        fc.update()

def smooth_every_action_in_scene():
    """Force BEZIER eased curves across ALL actions in the .blend (character, car, water, camera, props)."""
    for act in bpy.data.actions:
        smooth_all_action_curves(act, interp="BEZIER")

def key_bone_rot(arm_obj, bone_name, frame, euler_xyz, anticipation=None, overshoot_pct=0.0):
    """Set bone Euler rotation keyframe with optional anticipation & overshoot/settle!"""
    pb = arm_obj.pose.bones.get(bone_name)
    if pb is None:
        return
    pb.rotation_mode = "XYZ"
    if anticipation is not None:
        ant_frame, ant_xyz = anticipation
        pb.rotation_euler = Euler(ant_xyz, "XYZ")
        pb.keyframe_insert(data_path="rotation_euler", frame=int(ant_frame))
    if overshoot_pct > 0:
        pb.rotation_euler = Euler(tuple(v * (1.0 + overshoot_pct) for v in euler_xyz), "XYZ")
        pb.keyframe_insert(data_path="rotation_euler", frame=int(frame))
        pb.rotation_euler = Euler(euler_xyz, "XYZ")
        pb.keyframe_insert(data_path="rotation_euler", frame=int(frame + 5))
    else:
        pb.rotation_euler = Euler(euler_xyz, "XYZ")
        pb.keyframe_insert(data_path="rotation_euler", frame=int(frame))

def key_pose_staggered(arm_obj, base_frame, pose_dict, offsets=None, overshoot_pct=0.06):
    """
    Rule 1 Biomechanical Lag (hips move 3-5f BEFORE spine, spine 3-5f BEFORE head/arms!):
      pelvis (+0f) -> spine_01 (+3f) -> spine_02 (+4f) -> spine_03 (+5f)
      -> neck/clavicle (+7f) -> head/upperarm (+8f) -> lowerarm (+10f) -> hand (+12f)
    """
    if offsets is None:
        offsets = {
            "pelvis": 0,
            "thigh_l": 0, "thigh_r": 1, "calf_l": 2, "calf_r": 3, "foot_l": 4, "foot_r": 5,
            "spine_01": 3, "spine_02": 4, "spine_03": 5,
            "neck_01": 7, "clavicle_l": 7, "clavicle_r": 7,
            "head": 8, "upperarm_l": 8, "upperarm_r": 9,
            "lowerarm_l": 10, "lowerarm_r": 11,
            "hand_l": 12, "hand_r": 13,
        }
    for bname, rot_xyz in pose_dict.items():
        off = offsets.get(bname, 0)
        key_bone_rot(arm_obj, bname, base_frame + off, rot_xyz, overshoot_pct=overshoot_pct)

# Asymmetric 80/20 FACS Emotion Presets (Dr. Paul Ekman Action Units -> ARKit shape keys!)
FACS_PRESETS = {
    "neutral": {},
    "panic": {
        "browInnerUp": 0.92, "browOuterUpLeft": 0.78, "browOuterUpRight": 0.64,
        "eyeWideLeft": 0.88, "eyeWideRight": 0.76,
        "jawOpen": 0.68, "mouthStretchLeft": 0.62, "mouthStretchRight": 0.52,
        "mouthLowerDownLeft": 0.45, "mouthLowerDownRight": 0.36,
        "noseSneerLeft": 0.22,
    },
    "strain": {
        "browDownLeft": 0.82, "browDownRight": 0.70,
        "eyeSquintLeft": 0.68, "eyeSquintRight": 0.56,
        "jawOpen": 0.32, "mouthStretchLeft": 0.55, "mouthStretchRight": 0.45,
        "mouthUpperUpLeft": 0.38, "mouthUpperUpRight": 0.28,
        "noseSneerLeft": 0.40, "noseSneerRight": 0.32,
    },
    "shock": {
        "browInnerUp": 0.98, "browOuterUpLeft": 0.92, "browOuterUpRight": 0.80,
        "eyeWideLeft": 0.96, "eyeWideRight": 0.88,
        "jawOpen": 0.84, "mouthFunnel": 0.42,
    },
    "determined": {
        "browDownLeft": 0.68, "browDownRight": 0.54,
        "eyeSquintLeft": 0.44, "eyeSquintRight": 0.36,
        "mouthPressLeft": 0.45, "mouthPressRight": 0.35, "jawForward": 0.20,
    },
    "relief": {
        "browInnerUp": 0.28, "cheekSquintLeft": 0.48, "cheekSquintRight": 0.38,
        "mouthSmileLeft": 0.64, "mouthSmileRight": 0.52,
        "jawOpen": 0.34,
    },
    "duchenne_smile": {
        "cheekSquintLeft": 0.62, "cheekSquintRight": 0.50,
        "mouthSmileLeft": 0.88, "mouthSmileRight": 0.74,
        "browOuterUpLeft": 0.22, "browOuterUpRight": 0.14,
        "mouthDimpleLeft": 0.30, "mouthDimpleRight": 0.22,
    },
}

def key_facs_emotion(body_obj, frame, emotion_name, intensity=1.0):
    """Apply asymmetric 80/20 FACS emotion cleanly to MakeHuman HD ARKit shape keys!"""
    sks = body_obj.data.shape_keys
    if not sks:
        return
    preset = FACS_PRESETS.get(emotion_name, {})
    for kb in sks.key_blocks:
        if kb.name == "Basis" or kb.name.startswith("eyeBlink"):
            continue
        target = preset.get(kb.name, 0.0) * intensity
        kb.value = target
        kb.keyframe_insert(data_path="value", frame=int(frame))

def add_purposeful_blinks(body_obj, blink_frames):
    """Asymmetric Pixar blinks: 2 frames fast close, 4-5 frames soft reopen!"""
    sks = body_obj.data.shape_keys
    if not sks:
        return
    bl_l = sks.key_blocks.get("eyeBlinkLeft")
    bl_r = sks.key_blocks.get("eyeBlinkRight")
    if not bl_l or not bl_r:
        return
    for bf in blink_frames:
        for kb, delay in [(bl_l, 0), (bl_r, 1)]:
            f = int(bf + delay)
            kb.value = 0.0; kb.keyframe_insert(data_path="value", frame=f - 2)
            kb.value = 1.0; kb.keyframe_insert(data_path="value", frame=f)
            kb.value = 0.0; kb.keyframe_insert(data_path="value", frame=f + 5)

def add_eye_saccades(eyes, keyframes_xyz):
    """1-2 frame snappy eye darts leading every head turn!"""
    for e_obj in eyes:
        for frame, target_rot in keyframes_xyz:
            e_obj.rotation_mode = "XYZ"
            e_obj.rotation_euler = Euler(target_rot, "XYZ")
            e_obj.keyframe_insert(data_path="rotation_euler", frame=int(frame))

def add_breathing_hold(arm_obj, f_start, f_end, rate_hz=0.58, amp=0.048, fps=30):
    """Continuous living chest/shoulder breathing + hip weight shifts + subtle micro head-nods!"""
    step = max(4, int(fps / (rate_hz * 4)))
    for f in range(int(f_start), int(f_end) + 1, step):
        t = f / fps
        ph = math.sin(2.0 * math.pi * rate_hz * t)
        ph_hip = math.sin(2.0 * math.pi * (rate_hz * 0.42) * t + 0.8)
        ph_nod = math.sin(2.0 * math.pi * (rate_hz * 0.65) * t + 1.4)
        pelv = arm_obj.pose.bones.get("pelvis")
        if pelv:
            pelv.rotation_mode = "XYZ"
            pelv.rotation_euler.y += ph_hip * amp * 0.35
            pelv.keyframe_insert(data_path="rotation_euler", frame=f)
        sp = arm_obj.pose.bones.get("spine_02")
        if sp:
            sp.rotation_mode = "XYZ"
            sp.rotation_euler.x += ph * amp
            sp.rotation_euler.z += ph_hip * amp * 0.25
            sp.keyframe_insert(data_path="rotation_euler", frame=f)
        hd = arm_obj.pose.bones.get("head")
        if hd:
            hd.rotation_mode = "XYZ"
            hd.rotation_euler.x += ph_nod * amp * 0.28
            hd.keyframe_insert(data_path="rotation_euler", frame=f)
        for side, s in [("clavicle_l", -1), ("clavicle_r", 1)]:
            cl = arm_obj.pose.bones.get(side)
            if cl:
                cl.rotation_mode = "XYZ"
                cl.rotation_euler.y += s * ph * amp * 0.45
                cl.keyframe_insert(data_path="rotation_euler", frame=f)

def key_camera_shot(cam_obj, target_empty, frame, cam_pos, look_pos, lens_mm=35.0, roll_deg=0.0):
    """Keyframe flying camera position, cinematic focal length, Dutch roll, and look-target empty."""
    cam_obj.location = Vector(cam_pos)
    cam_obj.data.lens = float(lens_mm)
    cam_obj.keyframe_insert(data_path="location", frame=int(frame))
    cam_obj.data.keyframe_insert(data_path="lens", frame=int(frame))
    target_empty.location = Vector(look_pos)
    target_empty.keyframe_insert(data_path="location", frame=int(frame))
    cam_obj.rotation_euler.y = math.radians(roll_deg)
    cam_obj.keyframe_insert(data_path="rotation_euler", index=1, frame=int(frame))

def add_handheld_noise_modifiers(cam_rig_obj, loc_strength=0.022, rot_strength=0.008, scale=36.0):
    """Low-frequency NOISE modifiers on camera rig Empty for organic handheld drift (never static!)."""
    act = cam_rig_obj.animation_data.action if cam_rig_obj.animation_data else None
    if not act:
        return
    for fc in iter_action_fcurves(act):
        if fc.data_path not in ("location", "rotation_euler"):
            continue
        mod = fc.modifiers.new(type="NOISE")
        mod.scale = scale + fc.array_index * 7.0
        mod.strength = loc_strength if fc.data_path == "location" else rot_strength
        mod.phase = fc.array_index * 19.3 + 4.1
        mod.depth = 2
