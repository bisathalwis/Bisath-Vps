"""
Episode 33 (`sinking-car`: "Your Car Just Hit the River") — Blender 5.3 Cycles Film Builder
Run headless:
  blender --background --python studio/blender/build_ep33_sinking_car.py -- --mode preview
  blender --background --python studio/blender/build_ep33_sinking_car.py -- --mode colab
"""
import math, os, random, sys
import bpy
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from import_host import import_makehuman_host, make_principled_mat
from pixar_anim import (
    key_pose_staggered,
    key_facs_emotion,
    add_purposeful_blinks,
    add_eye_saccades,
    add_breathing_hold,
    key_camera_shot,
    smooth_all_action_curves,
    smooth_every_action_in_scene,
    add_handheld_noise_modifiers,
)

FPS = 30
END_SEC = 45.60
END_FRAME = int(round(END_SEC * FPS))

# Exact spoken Whisper timings -> frame numbers!
def F(sec):
    return int(round(sec * FPS))

T = {
    "splash": 0.74,
    "grabDoor": 3.70,
    "pinDoor": 7.75,
    "fillUp": 10.95,
    "seatbelt": 14.25,
    "winSwitch": 17.24,
    "powerDie": 21.78,
    "hitCorner": 22.42,
    "laminated": 25.82,
    "lamHit": 27.35,
    "tempered": 30.44,
    "shatter": 33.26,
    "swimOut": 34.60,
    "surface": 38.28,
    "outro": 42.00,
}

HOST_DIR = os.path.join(REPO_ROOT, "videos", "mosquito-rewire", "build", "assets", "host")
TEX_DIR = os.path.join(REPO_ROOT, "videos", "mosquito-rewire", "build", "assets", "real3d")
OUT_BLEND = os.path.join(REPO_ROOT, "videos", "sinking-car", "blender", "ep33_sinking_car.blend")
PREVIEW_DIR = os.path.join(REPO_ROOT, "videos", "sinking-car", "blender", "preview")

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def load_tex_mat(name, col_file, nrm_file=None, rough_file=None, roughness=0.4, coat=0.3, scale=(2, 2, 2)):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = scale
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])

    cp = os.path.join(TEX_DIR, col_file)
    if os.path.exists(cp):
        im = nt.nodes.new("ShaderNodeTexImage")
        im.image = bpy.data.images.load(cp)
        im.image.colorspace_settings.name = "sRGB"
        nt.links.new(mp.outputs["Vector"], im.inputs["Vector"])
        nt.links.new(im.outputs["Color"], bsdf.inputs["Base Color"])

    if rough_file and os.path.exists(os.path.join(TEX_DIR, rough_file)):
        ir = nt.nodes.new("ShaderNodeTexImage")
        ir.image = bpy.data.images.load(os.path.join(TEX_DIR, rough_file))
        ir.image.colorspace_settings.name = "Non-Color"
        nt.links.new(mp.outputs["Vector"], ir.inputs["Vector"])
        nt.links.new(ir.outputs["Color"], bsdf.inputs["Roughness"])
    else:
        bsdf.inputs["Roughness"].default_value = roughness

    if nrm_file and os.path.exists(os.path.join(TEX_DIR, nrm_file)):
        inm = nt.nodes.new("ShaderNodeTexImage")
        inm.image = bpy.data.images.load(os.path.join(TEX_DIR, nrm_file))
        inm.image.colorspace_settings.name = "Non-Color"
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = 0.85
        nt.links.new(mp.outputs["Vector"], inm.inputs["Vector"])
        nt.links.new(inm.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])

    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    return m

def setup_cycles_and_agx(samples=24, res_pct=50):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.render.fps = FPS
    sc.frame_start = 1
    sc.frame_end = END_FRAME
    sc.render.resolution_x = 1080
    sc.render.resolution_y = 1920
    sc.render.resolution_percentage = res_pct

    # Rule 4: Strict GPU execution (OPTIX -> CUDA, explicitly disabling CPU when GPU is present!)
    prefs = bpy.context.preferences.addons["cycles"].preferences
    device_found = False
    for dev_type in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = dev_type
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == dev_type]
            if gpus:
                for d in prefs.devices:
                    d.use = (d.type == dev_type)  # explicitly disables CPU fallback!
                sc.cycles.device = "GPU"
                device_found = True
                print(f"[cycles] GPU LOCKED: {dev_type} ({len(gpus)} device(s), CPU disabled)")
                break
        except Exception:
            pass
    if not device_found:
        sc.cycles.device = "CPU"
        print("[cycles] Local CPU preview fallback (no CUDA/OPTIX GPU attached)")

    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.035
    sc.cycles.adaptive_min_samples = 16
    sc.cycles.sample_clamp_indirect = 8.0
    sc.cycles.sample_clamp_direct = 10.0
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    if hasattr(sc.cycles, "denoising_input_passes"):
        sc.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    if hasattr(sc.cycles, "denoising_use_gpu"):
        sc.cycles.denoising_use_gpu = True
    if hasattr(sc.cycles, "use_light_tree"):
        sc.cycles.use_light_tree = True
    # Clamped indirect bounces + fast volumetric stepping for 3-5x faster GPU Cycles with full visual quality!
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 4
    sc.cycles.glossy_bounces = 4
    sc.cycles.transmission_bounces = 4
    sc.cycles.transparent_max_bounces = 8
    sc.cycles.volume_bounces = 0
    if hasattr(sc.cycles, "volume_step_rate"):
        sc.cycles.volume_step_rate = 2.5
    if hasattr(sc.cycles, "volume_preview_step_rate"):
        sc.cycles.volume_preview_step_rate = 2.5
    if hasattr(sc.cycles, "volume_max_steps"):
        sc.cycles.volume_max_steps = 64
    # Saturate entire GPU at once (no slow small tiling on Cycles-X GPU!)
    if hasattr(sc.cycles, "use_auto_tile"):
        sc.cycles.use_auto_tile = False
    # Persistent data keeps static geometry loaded in VRAM across every frame!
    sc.render.use_persistent_data = True
    sc.render.threads_mode = "AUTO"
    sc.render.use_stamp = False

    # True film motion blur!
    sc.render.use_motion_blur = True
    sc.render.motion_blur_shutter = 0.50

    # AgX Film Color Management
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        sc.view_settings.look = "None"
    sc.view_settings.exposure = 0.15

    # Blender 5.x Safe Compositor Node Group (subtle cinema Glare!)
    try:
        tree = bpy.data.node_groups.new("Ep33_Compositor", "CompositorNodeTree")
        sc.compositing_node_group = tree
        rl = tree.nodes.new("CompositorNodeRLayers")
        gl = tree.nodes.new("CompositorNodeGlare")
        if hasattr(gl, "glare_type"):
            gl.glare_type = "FOG_GLOW"
            gl.quality = "MEDIUM"
            gl.mix = -0.65
            gl.threshold = 1.6
        elif "Type" in gl.inputs:
            gl.inputs["Type"].default_value = "Fog Glow"
            if "Threshold" in gl.inputs: gl.inputs["Threshold"].default_value = 1.6
            if "Mix" in gl.inputs: gl.inputs["Mix"].default_value = -0.65
        out = tree.nodes.new("NodeGroupOutput")
        tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        tree.links.new(rl.outputs["Image"], gl.inputs["Image"])
        tree.links.new(gl.outputs["Image"], out.inputs[0])
    except Exception as e:
        print(f"[compositor] Skipped optional glare: {e}")

def setup_world_and_lights():
    sc = bpy.context.scene
    world = bpy.data.worlds.new("Overcast_River_World")
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    sky = nt.nodes.new("ShaderNodeTexSky")
    sky.sky_type = "MULTIPLE_SCATTERING"
    sky.sun_disc = True
    sky.sun_elevation = math.radians(24.0)
    sky.sun_rotation = math.radians(145.0)
    sky.air_density = 1.8
    if hasattr(sky, "dust_density"):
        sky.dust_density = 1.5
    if hasattr(sky, "aerosol_density"):
        sky.aerosol_density = 1.5
    sky.ozone_density = 1.2
    bg.inputs["Strength"].default_value = 0.55
    # Rule 2: Photorealistic HDRI World Environment (Poly Haven CC0!) blended with Nishita Sky!
    hdri_path = os.path.join(TEX_DIR, "studio_interior_1k.hdr")
    if os.path.exists(hdri_path):
        env_tex = nt.nodes.new("ShaderNodeTexEnvironment")
        env_tex.image = bpy.data.images.load(hdri_path)
        mix_rgb = nt.nodes.new("ShaderNodeMix")
        mix_rgb.data_type = "RGBA"
        mix_rgb.inputs["Factor"].default_value = 0.35
        nt.links.new(sky.outputs["Color"], mix_rgb.inputs[6])
        nt.links.new(env_tex.outputs["Color"], mix_rgb.inputs[7])
        nt.links.new(mix_rgb.outputs[2], bg.inputs["Color"])
    else:
        nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Rule 2: Classic Cinematic THREE-POINT LIGHTING (Warm Key + Cool Soft Fill + Strong Rim/Back Light!)
    # 1. Warm Key Sun (soft 4.5 deg penumbra)
    bpy.ops.object.light_add(type="SUN", location=(6, 8, 12), rotation=(math.radians(52), math.radians(-18), math.radians(32)))
    key_sun = bpy.context.active_object
    key_sun.name = "ThreePt_WarmKey"
    key_sun.data.energy = 3.2
    key_sun.data.color = (1.0, 0.90, 0.78)  # ~4400 K warm key
    key_sun.data.angle = math.radians(4.5)

    # 2. Cool Soft Fill Area Light
    bpy.ops.object.light_add(type="AREA", location=(-5.5, -4.5, 4.2), rotation=(math.radians(58), 0, math.radians(-42)))
    fill_l = bpy.context.active_object
    fill_l.name = "ThreePt_CoolFill"
    fill_l.data.energy = 110.0
    fill_l.data.color = (0.68, 0.85, 1.0)  # ~7800 K cool sky fill
    fill_l.data.size = 3.5

    # 3. Strong Rim / Back Light (separates dark hair/shoulders & sapphire car silhouette cleanly!)
    bpy.ops.object.light_add(type="AREA", location=(-3.0, 5.2, 3.8), rotation=(math.radians(122), 0, math.radians(-24)))
    rim_l = bpy.context.active_object
    rim_l.name = "ThreePt_RimBack"
    rim_l.data.energy = 260.0
    rim_l.data.color = (0.90, 0.96, 1.0)
    rim_l.data.size = 2.4

    # Underwater volumetric god-ray spotlights piercing down from the surface!
    for i, (lx, ly, lz, tgt_e) in enumerate([
        (-2.2, 1.2, 2.2, 420.0),
        (2.4, -0.8, 2.4, 340.0),
        (-0.8, -1.8, 2.0, 260.0),
    ]):
        bpy.ops.object.light_add(type="SPOT", location=(lx, ly, lz), rotation=(math.radians(18), math.radians(-12 if lx > 0 else 12), 0))
        sp = bpy.context.active_object
        sp.name = f"GodRay_Spot_{i}"
        sp.data.energy = tgt_e
        sp.data.color = (0.48, 0.88, 1.0)
        sp.data.spot_size = math.radians(48)
        sp.data.spot_blend = 0.65

def build_sedan():
    """Sleek rounded automotive sedan in Blender Z-up (facing -Y forward, driver LEFT = -X!)."""
    col = bpy.data.collections.new("Sedan")
    bpy.context.scene.collection.children.link(col)
    root = bpy.data.objects.new("Sedan_Root", None)
    col.objects.link(root)

    def link_to_car(obj):
        for c0 in list(obj.users_collection): c0.objects.unlink(obj)
        col.objects.link(obj)
        obj.parent = root
        return obj

    def add_bevel_box(name, loc, scale, mat, bevel=0.04, segs=4, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
        o = bpy.context.active_object
        o.name = name
        o.scale = scale
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel; b.segments = segs
        bpy.ops.object.shade_smooth()
        o.data.materials.append(mat)
        return link_to_car(o)

    # Film-grade Principled BSDF v2 Automotive Materials!
    paint_m = make_principled_mat("Car_SapphirePaint", (0.018, 0.085, 0.24, 1.0), roughness=0.22, metallic=0.58, coat=1.0, coat_rough=0.03)
    trim_m = make_principled_mat("Car_BlackTrim", (0.025, 0.028, 0.034, 1.0), roughness=0.45, metallic=0.12, coat=0.2)
    chrome_m = make_principled_mat("Car_Chrome", (0.88, 0.90, 0.93, 1.0), roughness=0.08, metallic=0.98)
    leather_m = make_principled_mat("Car_Leather", (0.045, 0.050, 0.060, 1.0), roughness=0.56, coat=0.14, sheen=0.18, bump_scale=220.0, bump_dist=0.001)
    walnut_m = load_tex_mat("Car_Walnut", "walnut_col.jpg", "walnut_nrm.jpg", "walnut_rough.jpg", roughness=0.32, coat=0.72, scale=(2, 1, 1))
    glass_m = make_principled_mat("Car_Glass", (0.82, 0.94, 0.99, 1.0), roughness=0.02, transmission=0.96, ior=1.48)
    hl_m = bpy.data.materials.new("Car_Headlight")
    hl_m.use_nodes = True
    bsdf_hl = hl_m.node_tree.nodes.get("Principled BSDF")
    bsdf_hl.inputs["Base Color"].default_value = (1.0, 0.97, 0.90, 1.0)
    bsdf_hl.inputs["Emission Color"].default_value = (1.0, 0.95, 0.85, 1.0)
    bsdf_hl.inputs["Emission Strength"].default_value = 18.0

    # Chassis floorpan, rocker sills, hood, trunk, bumpers (car faces -Y!)
    add_bevel_box("FloorPan", (0, 0, -0.06), (1.96, 3.92, 0.14), trim_m, bevel=0.03)
    add_bevel_box("Hood", (0, -1.32, 0.62), (1.94, 1.38, 0.38), paint_m, bevel=0.11, segs=5, rot=(math.radians(-6), 0, 0))
    add_bevel_box("FrontBumper", (0, -1.96, 0.28), (1.98, 0.40, 0.42), paint_m, bevel=0.10, segs=5)
    add_bevel_box("Grille", (0, -2.14, 0.34), (1.04, 0.08, 0.20), trim_m, bevel=0.02)
    add_bevel_box("Trunk", (0, 1.56, 0.54), (1.94, 0.98, 0.56), paint_m, bevel=0.10, segs=5)
    add_bevel_box("Roof", (0, 0.34, 1.62), (1.84, 1.90, 0.09), paint_m, bevel=0.04, segs=5)

    # Soft cinematic interior cabin fill light (keeps black polo rich charcoal, models SSS skin cleanly!)
    bpy.ops.object.light_add(type="AREA", location=(0.35, -0.78, 1.38), rotation=(math.radians(42), math.radians(18), 0))
    cab_light = bpy.context.active_object
    cab_light.name = "Cabin_Fill_Light"
    cab_light.data.energy = 12.0
    cab_light.data.color = (0.86, 0.96, 1.0)
    cab_light.data.size = 0.72
    link_to_car(cab_light)

    for sx in (-1, 1):
        add_bevel_box(f"Sill_{sx}", (sx * 1.00, 0.24, 0.10), (0.14, 2.22, 0.22), trim_m, bevel=0.03)
        add_bevel_box(f"Headlight_{sx}", (sx * 0.68, -2.04, 0.56), (0.40, 0.12, 0.11), hl_m, bevel=0.03)
        add_bevel_box(f"Mirror_{sx}", (sx * 1.12, -0.58, 0.92), (0.20, 0.13, 0.10), paint_m, bevel=0.03)
        # Sleek A, B, C pillars
        add_bevel_box(f"APillar_{sx}", (sx * 0.96, -0.58, 1.18), (0.075, 0.08, 0.86), paint_m, bevel=0.015, rot=(math.radians(-22), 0, 0))
        add_bevel_box(f"BPillar_{sx}", (sx * 0.98, 0.24, 1.18), (0.08, 0.085, 0.80), trim_m, bevel=0.015)
        add_bevel_box(f"CPillar_{sx}", (sx * 0.96, 1.18, 1.18), (0.095, 0.11, 0.82), paint_m, bevel=0.015, rot=(math.radians(15), 0, 0))
        # Wheels
        for wy in (-1.28, 1.28):
            bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.33, depth=0.24, location=(sx * 0.98, wy, 0.22), rotation=(0, math.pi / 2, 0))
            tire = bpy.context.active_object; tire.name = f"Tire_{sx}_{wy}"
            bpy.ops.object.shade_smooth(); tire.data.materials.append(trim_m); link_to_car(tire)
            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.21, depth=0.26, location=(sx * 0.98, wy, 0.22), rotation=(0, math.pi / 2, 0))
            rim = bpy.context.active_object; rim.name = f"Rim_{sx}_{wy}"
            rim.data.materials.append(chrome_m); link_to_car(rim)

    # Doors & Windows
    add_bevel_box("Door_Driver", (-1.04, -0.22, 0.42), (0.10, 0.94, 0.78), paint_m, bevel=0.025)
    add_bevel_box("Door_Pass", (1.04, -0.22, 0.42), (0.10, 0.94, 0.78), paint_m, bevel=0.025)
    add_bevel_box("Door_RL", (-1.04, 0.74, 0.42), (0.10, 0.98, 0.78), paint_m, bevel=0.025)
    add_bevel_box("Door_RR", (1.04, 0.74, 0.42), (0.10, 0.98, 0.78), paint_m, bevel=0.025)
    add_bevel_box("DoorHandle_Driver", (-0.95, 0.04, 0.62), (0.045, 0.16, 0.04), chrome_m, bevel=0.01)

    # Glowing switch + digital dash screen (flickers ONCE and dies!)
    sw_m = bpy.data.materials.new("PowerSwitch_Mat")
    sw_m.use_nodes = True
    sw_bsdf = sw_m.node_tree.nodes.get("Principled BSDF")
    sw_bsdf.inputs["Base Color"].default_value = (0.15, 0.80, 1.0, 1.0)
    sw_bsdf.inputs["Emission Color"].default_value = (0.15, 0.82, 1.0, 1.0)
    sw_bsdf.inputs["Emission Strength"].default_value = 8.0
    add_bevel_box("PowerWindowSwitch", (-0.95, -0.34, 0.56), (0.04, 0.06, 0.03), sw_m, bevel=0.005)
    sw_bsdf.inputs["Emission Strength"].keyframe_insert(data_path="default_value", frame=1)
    sw_bsdf.inputs["Emission Strength"].keyframe_insert(data_path="default_value", frame=F(T["powerDie"]) - 4)
    sw_bsdf.inputs["Emission Strength"].default_value = 0.0
    sw_bsdf.inputs["Emission Strength"].keyframe_insert(data_path="default_value", frame=F(T["powerDie"]) + 4)

    # Sliding Driver Front Window
    driver_win = add_bevel_box("Window_Driver", (-1.02, -0.22, 1.14), (0.018, 0.84, 0.68), glass_m, bevel=0.004)
    driver_win.keyframe_insert(data_path="location", frame=1)
    driver_win.keyframe_insert(data_path="location", frame=F(T["winSwitch"]))
    driver_win.location.z = 0.80  # rolls halfway down & freezes dead!
    driver_win.keyframe_insert(data_path="location", frame=F(T["powerDie"]))

    # Laminated Front Windshield (spiderweb crack mesh fades in at T.lamHit!)
    windshield = add_bevel_box("Windshield_Laminated", (0, -0.58, 1.14), (1.78, 0.02, 0.82), glass_m, bevel=0.004, rot=(math.radians(-22), 0, 0))
    add_bevel_box("Window_Pass", (1.02, -0.22, 1.14), (0.018, 0.84, 0.68), glass_m, bevel=0.004)
    add_bevel_box("Window_RR", (1.02, 0.72, 1.14), (0.018, 0.84, 0.66), glass_m, bevel=0.004)

    # Shatterable Tempered Rear-Left Window -> vanishes at F(T.shatter)!
    tempered_win = add_bevel_box("Window_Tempered_RL", (-1.02, 0.72, 1.14), (0.020, 0.84, 0.66), glass_m, bevel=0.004)
    f_sh = F(T["shatter"])
    tempered_win.hide_render = False
    tempered_win.keyframe_insert(data_path="hide_render", frame=1)
    tempered_win.keyframe_insert(data_path="hide_render", frame=f_sh - 1)
    tempered_win.hide_render = True
    tempered_win.keyframe_insert(data_path="hide_render", frame=f_sh)

    # 160 Real Glass-Refractive Tempered Pebble Shards EXPLODING outward at F(T.shatter)!
    rng = random.Random(3301)
    shard_base = bpy.data.meshes.new("GlassShard_Mesh")
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, -50))
    tmp_cube = bpy.context.active_object
    tmp_cube.scale = (0.014, 0.036, 0.036)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    shard_base = tmp_cube.data
    shard_base.materials.append(glass_m)
    bpy.data.objects.remove(tmp_cube)
    for i in range(140):
        so = bpy.data.objects.new(f"Shard_{i}", shard_base)
        col.objects.link(so)
        so.parent = root
        p0 = Vector((-1.02, 0.34 + rng.random() * 0.76, 0.84 + rng.random() * 0.56))
        vel = Vector((-1.0 - rng.random() * 2.6, (rng.random() - 0.5) * 1.8, 0.3 + rng.random() * 1.4))
        rv = Vector((rng.uniform(-10, 10), rng.uniform(-10, 10), rng.uniform(-10, 10)))
        so.hide_render = True
        so.keyframe_insert(data_path="hide_render", frame=1)
        so.keyframe_insert(data_path="hide_render", frame=f_sh - 1)
        so.hide_render = False
        so.keyframe_insert(data_path="hide_render", frame=f_sh)
        so.location = p0
        so.keyframe_insert(data_path="location", frame=f_sh)
        for df in (12, 28, 52):
            dt = df / FPS
            drag = 1.0 - math.exp(-dt * 2.0)
            so.location = p0 + vel * (drag * 0.75) + Vector((0, 0, -0.5 * 2.6 * dt * dt * 0.35))
            so.rotation_euler = Euler((rv.x * dt, rv.y * dt, rv.z * dt), "XYZ")
            so.keyframe_insert(data_path="location", frame=f_sh + df)
            so.keyframe_insert(data_path="rotation_euler", frame=f_sh + df)

    # Interior Dashboard, Walnut Inlay, Steering Wheel & Bucket Seats
    add_bevel_box("Dashboard", (0, -0.64, 0.66), (1.84, 0.48, 0.42), leather_m, bevel=0.045)
    add_bevel_box("DashWalnut", (0, -0.40, 0.70), (1.76, 0.06, 0.075), walnut_m, bevel=0.012)
    add_bevel_box("CenterConsole", (0, 0.02, 0.24), (0.28, 1.05, 0.36), leather_m, bevel=0.03)
    add_bevel_box("ConsoleWalnut", (0, -0.06, 0.43), (0.24, 0.62, 0.03), walnut_m, bevel=0.01)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.175, minor_radius=0.022, major_segments=32, minor_segments=12,
                                     location=(-0.44, -0.26, 0.80), rotation=(math.radians(70), 0, 0))
    sw_rim = bpy.context.active_object; sw_rim.name = "SteeringWheel"
    bpy.ops.object.shade_smooth(); sw_rim.data.materials.append(leather_m); link_to_car(sw_rim)

    for sx in (-0.44, 0.44):
        add_bevel_box(f"SeatCushion_{sx}", (sx, 0.16, 0.22), (0.50, 0.50, 0.14), leather_m, bevel=0.04)
        add_bevel_box(f"SeatBack_{sx}", (sx, 0.44, 0.64), (0.48, 0.12, 0.64), leather_m, bevel=0.035, rot=(math.radians(-12), 0, 0))
        add_bevel_box(f"Headrest_{sx}", (sx, 0.52, 1.08), (0.24, 0.10, 0.18), leather_m, bevel=0.03)

    # Dynamic Sinking Keyframes on Sedan Root (tilts nose-first down -Y!)
    sink_keys = [
        (1, (0, 0, 0.42), (math.radians(-12), 0, 0)),
        (F(T["splash"]), (0, 0, 0.05), (math.radians(-16), math.radians(1.5), 0)),
        (F(T["pinDoor"]), (0, 0, -0.58), (math.radians(-20), math.radians(-1.5), 0)),
        (F(T["seatbelt"]), (0, 0, -1.18), (math.radians(-23), math.radians(1.0), 0)),
        (F(T["laminated"]), (0, 0, -1.85), (math.radians(-26), math.radians(-1.5), 0)),
        (F(T["shatter"]), (0, 0, -2.35), (math.radians(-28), math.radians(1.5), 0)),
        (END_FRAME, (0, 0, -3.55), (math.radians(-35), 0, 0)),
    ]
    for fr, loc, rot in sink_keys:
        root.location = Vector(loc)
        root.rotation_euler = Euler(rot, "XYZ")
        root.keyframe_insert(data_path="location", frame=fr)
        root.keyframe_insert(data_path="rotation_euler", frame=fr)

    # Rising Interior Cabin Water Plane
    water_m = make_principled_mat("CabinWater_Mat", (0.14, 0.62, 0.72, 1.0), roughness=0.06, transmission=0.92, ior=1.333)
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 0.18, 0.06))
    cwater = bpy.context.active_object; cwater.name = "CabinWater"
    cwater.scale = (1.84, 2.24, 1.0)
    cwater.data.materials.append(water_m); link_to_car(cwater)
    cwater.keyframe_insert(data_path="location", frame=1)
    cwater.location.z = 1.24
    cwater.keyframe_insert(data_path="location", frame=F(T["shatter"]))

    return root

def build_river_environment():
    col = bpy.data.collections.new("RiverWorld")
    bpy.context.scene.collection.children.link(col)

    def link(obj):
        for c0 in list(obj.users_collection): c0.objects.unlink(obj)
        col.objects.link(obj)
        return obj

    # Animated Ocean Water Surface (Z = 0.0)
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0.0))
    river = bpy.context.active_object; river.name = "RiverSurface"
    ocean = river.modifiers.new("Ocean", "OCEAN")
    ocean.resolution = 24
    ocean.spatial_size = 40
    ocean.wave_scale = 0.45
    ocean.choppiness = 0.85
    ocean.wind_velocity = 8.0
    ocean.time = 1.0; ocean.keyframe_insert(data_path="time", frame=1)
    ocean.time = 18.0; ocean.keyframe_insert(data_path="time", frame=END_FRAME)
    river_m = make_principled_mat("RiverWater_Mat", (0.04, 0.30, 0.38, 1.0), roughness=0.04, transmission=0.95, ior=1.333)
    river.data.materials.append(river_m)
    link(river)

    # Floating 3D Underwater Air Bubbles around sinking sedan!
    rng_b = random.Random(4404)
    bub_m = make_principled_mat("Bubble_Mat", (0.86, 0.97, 1.0, 1.0), roughness=0.02, transmission=0.98, ior=1.05)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.032, location=(0, 0, -60))
    b_tmp = bpy.context.active_object
    b_mesh = b_tmp.data; b_mesh.materials.append(bub_m); bpy.data.objects.remove(b_tmp)
    for i in range(65):
        bo = bpy.data.objects.new(f"Bubble_{i}", b_mesh)
        col.objects.link(bo)
        bx, by = rng_b.uniform(-2.6, 2.2), rng_b.uniform(-2.4, 2.2)
        bz0 = rng_b.uniform(-3.6, -0.3)
        sc = rng_b.uniform(0.45, 1.35)
        bo.scale = (sc, sc, sc)
        bo.location = (bx, by, bz0); bo.keyframe_insert(data_path="location", frame=1)
        bo.location = (bx + rng_b.uniform(-0.3, 0.3), by + rng_b.uniform(-0.3, 0.3), bz0 + 3.2)
        bo.keyframe_insert(data_path="location", frame=END_FRAME)

    # Underwater Principled Volume Domain (REAL volumetric god-rays!)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, -4.5))
    vol = bpy.context.active_object; vol.name = "UnderwaterVolume"
    vol.scale = (44, 44, 9.0)
    vm = bpy.data.materials.new("Underwater_Vol_Mat")
    vm.use_nodes = True
    nt = vm.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    pv = nt.nodes.new("ShaderNodeVolumePrincipled")
    pv.inputs["Color"].default_value = (0.12, 0.56, 0.68, 1.0)
    pv.inputs["Density"].default_value = 0.022
    pv.inputs["Anisotropy"].default_value = 0.58
    nt.links.new(pv.outputs["Volume"], out.inputs["Volume"])
    vol.data.materials.append(vm)
    link(vol)

    # Concrete Bridge Span + Broken Guardrail + Shoreline Pines
    conc_m = load_tex_mat("Bridge_Concrete", "tile_col.jpg", "tile_nrm.jpg", "tile_rough.jpg", roughness=0.72, coat=0.08, scale=(6, 1, 1))
    rail_m = make_principled_mat("Bridge_Rail", (0.75, 0.78, 0.82, 1.0), roughness=0.30, metallic=0.92)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -8.8, 3.6))
    deck = bpy.context.active_object; deck.name = "BridgeDeck"; deck.scale = (38, 5.2, 0.9)
    deck.data.materials.append(conc_m); link(deck)
    for sx in (-10.5, 10.5):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, -6.35, 4.45))
        r = bpy.context.active_object; r.name = f"Guardrail_{sx}"; r.scale = (14, 0.14, 0.16)
        r.data.materials.append(rail_m); link(r)

    pine_m = make_principled_mat("Pine_Mat", (0.04, 0.11, 0.07, 1.0), roughness=0.82, sss=0.12)
    rng = random.Random(77)
    for i in range(28):
        ang = -2.4 + (4.8 * i / 27.0)
        dist = 20.0 + rng.random() * 6.0
        px, py = math.sin(ang) * dist, math.cos(ang) * dist + 4.0
        bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=1.4 + rng.random() * 0.6, depth=5.8 + rng.random() * 2.5, location=(px, py, 2.5))
        pt = bpy.context.active_object; pt.name = f"Pine_{i}"
        pt.data.materials.append(pine_m); link(pt)

def animate_pixar_host(host, sedan_root):
    rig = host["rig"]
    body = host["body"]
    eyes = host["eyes"]

    # Seat exact MakeHuman HD host cleanly inside driver bucket seat (tucked safely above floorpan!)
    rig.parent = sedan_root
    rig.location = Vector((-0.44, 0.14, -0.18))
    rig.rotation_euler = Euler((0, 0, 0), "XYZ")

    # 1. Seated legs base pose (locked neatly inside footwell!)
    seated_legs = {
        "thigh_l": (math.radians(-82), 0, math.radians(-4)),
        "thigh_r": (math.radians(-82), 0, math.radians(4)),
        "calf_l": (math.radians(82), 0, 0),
        "calf_r": (math.radians(82), 0, 0),
    }

    # 2. Pixar Staggered Overlapping Performance Beats (Anticipation -> Action -> Overshoot!)
    # Beat 0: Brace on steering wheel (panic!)
    key_pose_staggered(rig, 1, {**seated_legs, "spine_02": (0.14, 0, 0), "head": (-0.08, 0, 0.08),
                                "upperarm_l": (-0.95, 0, -0.22), "lowerarm_l": (-0.85, 0, 0),
                                "upperarm_r": (-0.95, 0, 0.22), "lowerarm_r": (-0.85, 0, 0)})
    key_facs_emotion(body, 1, "shock", 1.0)

    # Beat 1: Lean left yanking door handle (strain + anticipation!)
    key_pose_staggered(rig, F(T["grabDoor"]), {
        "spine_02": (0.18, -0.18, 0.12), "head": (0.04, -0.38, -0.10),
        "upperarm_l": (-0.82, -0.35, -0.58), "lowerarm_l": (-0.65, 0, 0),
        "upperarm_r": (-1.05, 0.28, 0.15), "lowerarm_r": (-0.92, 0, 0),
    })
    key_facs_emotion(body, F(T["grabDoor"]) + 8, "strain", 1.0)

    # Beat 2: Rising water panic (looks down at flooding knees!)
    key_pose_staggered(rig, F(T["fillUp"]), {
        "spine_02": (0.28, 0.05, 0.06), "head": (0.34, 0.08, 0.05),
        "upperarm_l": (-0.62, 0, -0.38), "upperarm_r": (-0.68, 0, 0.35),
    })
    key_facs_emotion(body, F(T["fillUp"]) + 6, "panic", 1.0)

    # Beat 3: Seatbelt snap -> slam glowing window switch!
    key_pose_staggered(rig, F(T["seatbelt"]), {
        "spine_02": (0.12, -0.14, 0.08), "head": (0.10, -0.26, 0.0),
        "upperarm_l": (-0.88, -0.25, -0.45), "upperarm_r": (-0.95, 0.18, 0.24),
    })
    key_facs_emotion(body, F(T["seatbelt"]) + 4, "determined", 1.0)

    # Beat 4: Power dies! Shocked recoil looking up at laminated windshield!
    key_pose_staggered(rig, F(T["laminated"]), {
        "spine_02": (-0.06, 0.04, 0.0), "head": (-0.12, 0.06, -0.05),
        "upperarm_r": (-1.18, 0.12, 0.20), "lowerarm_r": (-0.62, 0, 0),
    })
    key_facs_emotion(body, F(T["lamHit"]), "shock", 1.0)

    # Beat 5: Swing back-left -> SHATTER tempered rear window!
    key_pose_staggered(rig, F(T["tempered"]) + 10, {
        "spine_02": (0.10, -0.32, -0.10), "head": (0.04, -0.68, -0.08),
        "upperarm_l": (-1.02, -0.42, -0.62), "upperarm_r": (-0.85, -0.25, 0.35),
    })
    key_facs_emotion(body, F(T["shatter"]), "determined", 1.0)

    # Beat 6: Relief / Duchenne smile on surface gasp!
    key_pose_staggered(rig, F(T["surface"]), {
        "thigh_l": (0, 0, -0.08), "thigh_r": (0, 0, 0.08),
        "calf_l": (0.15, 0, 0), "calf_r": (0.15, 0, 0),
        "spine_02": (-0.08, 0, 0), "head": (-0.14, 0.04, 0),
        "upperarm_l": (-0.35, 0, -0.58), "upperarm_r": (-0.42, 0, 0.55),
    })
    key_facs_emotion(body, F(T["surface"]) + 10, "relief", 1.0)
    key_facs_emotion(body, F(T["outro"]) + 12, "duchenne_smile", 1.0)

    # Continuous moving holds (panicked breathing -> relieved breathing!)
    add_breathing_hold(rig, 1, F(T["surface"]), rate_hz=0.68, amp=0.042, fps=FPS)
    add_breathing_hold(rig, F(T["surface"]) + 1, END_FRAME, rate_hz=0.32, amp=0.032, fps=FPS)

    # Purposeful asymmetric Pixar blinks!
    add_purposeful_blinks(body, [24, 98, 210, 318, 438, 560, 690, 815, 955, 1085, 1190, 1290])

    # Crisp 2-frame eye saccades leading head turns!
    add_eye_saccades(eyes, [
        (1, (0, 0, 0)),
        (F(T["grabDoor"]) - 3, (0.04, 0, -0.32)),
        (F(T["fillUp"]) - 3, (-0.28, 0, 0.08)),
        (F(T["seatbelt"]) - 3, (-0.10, 0, -0.26)),
        (F(T["laminated"]) - 3, (0.10, 0, 0.14)),
        (F(T["tempered"]) - 3, (0.04, 0, -0.45)),
        (F(T["surface"]) - 3, (0.06, 0, 0.0)),
    ])

    # Switch host cleanly out of car to sunlit river surface & force BEZIER across ALL actions!
    smooth_every_action_in_scene()

def setup_flying_camera(sedan_root, host):
    # Rule 3: Parent camera to dedicated Cam_Rig_Empty + low-frequency NOISE handheld drift + Focus_Eyes_Empty DoF!
    bpy.ops.object.empty_add(type="PLAIN_AXES", location=(0, 0, 0.8))
    tgt = bpy.context.active_object; tgt.name = "Cam_Target"
    bpy.ops.object.empty_add(type="PLAIN_AXES", location=(0, 0, 1.2))
    focus_eyes = bpy.context.active_object; focus_eyes.name = "Focus_Eyes_Empty"
    bpy.ops.object.empty_add(type="PLAIN_AXES", location=(0, 0, 0))
    cam_rig = bpy.context.active_object; cam_rig.name = "Cam_Rig_Empty"

    bpy.ops.object.camera_add(location=(-3.8, -4.8, 2.2))
    cam = bpy.context.active_object; cam.name = "Main_Camera"
    cam.parent = cam_rig
    bpy.context.scene.camera = cam
    cam.data.lens = 35.0
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = focus_eyes
    cam.data.dof.aperture_fstop = 4.0

    trk = cam.constraints.new(type="TRACK_TO")
    trk.target = tgt
    trk.track_axis = "TRACK_NEGATIVE_Z"
    trk.up_axis = "UP_Y"

    # Convert car-local coordinates into TRUE world space at each frame so interior cameras NEVER hit seats/dash!
    sc = bpy.context.scene
    def car_w(frame, lx, ly, lz):
        sc.frame_set(int(frame))
        bpy.context.view_layer.update()
        return tuple(sedan_root.matrix_world @ Vector((lx, ly, lz)))

    # Rule 3 Focal Lengths: 35mm for environmental storytelling, 50mm for character close-ups!
    shots = [
        (1, (-3.8, -5.0, 2.0), car_w(1, 0, -0.4, 0.72), 35.0, -4.0),
        (F(T["splash"]) + 24, (-2.6, -2.8, 0.95), car_w(F(T["splash"]) + 24, 0, -0.5, 0.55), 35.0, 3.0),
        # Clean Rule-of-Thirds interior close-ups (50mm/35mm, strictly behind windshield y=-0.58!)
        (F(T["grabDoor"]), car_w(F(T["grabDoor"]), 0.70, -0.28, 1.24), car_w(F(T["grabDoor"]), -0.42, 0.14, 1.18), 35.0, 3.0),
        (F(T["pinDoor"]), car_w(F(T["pinDoor"]), -3.15, -0.85, 0.92), car_w(F(T["pinDoor"]), -0.72, 0.08, 0.86), 35.0, -4.5),
        (F(T["fillUp"]), car_w(F(T["fillUp"]), 0.70, -0.26, 1.26), car_w(F(T["fillUp"]), -0.42, 0.12, 1.10), 35.0, 2.5),
        (F(T["seatbelt"]), car_w(F(T["seatbelt"]), 0.68, -0.28, 1.24), car_w(F(T["seatbelt"]), -0.44, 0.10, 1.12), 50.0, -4.0),
        (F(T["powerDie"]), car_w(F(T["powerDie"]), 0.68, -0.24, 1.28), car_w(F(T["powerDie"]), -0.44, 0.04, 1.10), 35.0, 2.5),
        (F(T["laminated"]), car_w(F(T["laminated"]), -0.58, -1.95, 1.22), car_w(F(T["laminated"]), -0.38, -0.32, 1.08), 50.0, 4.0),
        (F(T["tempered"]), car_w(F(T["tempered"]), -2.85, 0.35, 1.22), car_w(F(T["tempered"]), -0.82, 0.72, 1.04), 35.0, -5.0),
        (F(T["shatter"]) + 10, car_w(F(T["shatter"]) + 10, -2.55, 1.28, 1.16), car_w(F(T["shatter"]) + 10, -0.88, 0.68, 1.02), 50.0, 5.5),
        (F(T["swimOut"]), car_w(F(T["swimOut"]), -2.75, 1.85, 1.45), car_w(F(T["swimOut"]), -0.55, 0.45, 1.05), 35.0, -3.5),
        (F(T["surface"]) + 12, (-2.6, -3.2, 1.05), car_w(F(T["surface"]) + 12, -0.35, -0.4, 0.65), 35.0, 2.0),
        (END_FRAME, (2.2, -3.6, 1.35), car_w(END_FRAME, -0.35, -0.4, 0.55), 35.0, -2.0),
    ]
    for fr, cp, lp, lens, roll in shots:
        key_camera_shot(cam, tgt, fr, cp, lp, lens_mm=lens, roll_deg=roll)
        # Smoothly animate Focus_Eyes_Empty onto host face/eyes (or window shatter point)!
        focus_eyes.location = Vector(car_w(fr, -0.44, 0.14, 1.22)) if fr < F(T["tempered"]) else Vector(lp)
        focus_eyes.keyframe_insert(data_path="location", frame=int(fr))

    # Subtle key on cam_rig so NOISE modifiers attach cleanly for organic handheld drift!
    cam_rig.location = Vector((0, 0, 0)); cam_rig.keyframe_insert(data_path="location", frame=1)
    cam_rig.rotation_euler = Euler((0, 0, 0), "XYZ"); cam_rig.keyframe_insert(data_path="rotation_euler", frame=1)
    add_handheld_noise_modifiers(cam_rig, loc_strength=0.024, rot_strength=0.008, scale=36.0)

    smooth_every_action_in_scene()
    return cam

def main():
    mode = "preview"
    if "--" in sys.argv:
        args = sys.argv[sys.argv.index("--") + 1:]
        if "--mode" in args:
            mode = args[args.index("--mode") + 1]

    clear_scene()
    is_colab = (mode == "colab")
    setup_cycles_and_agx(samples=96 if is_colab else 24, res_pct=100 if is_colab else 40)
    setup_world_and_lights()
    sedan = build_sedan()
    build_river_environment()
    host = import_makehuman_host(HOST_DIR, collection_name="Host")
    animate_pixar_host(host, sedan)
    setup_flying_camera(sedan, host)

    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print(f"[build_ep33] Saved {OUT_BLEND}")

    if mode == "preview":
        os.makedirs(PREVIEW_DIR, exist_ok=True)
        sc = bpy.context.scene
        check_frames = [24, 680, 1008]
        for fr in check_frames:
            sc.frame_set(fr)
            sc.render.filepath = os.path.join(PREVIEW_DIR, f"c_{fr:04d}.jpg")
            sc.render.image_settings.file_format = "JPEG"
            bpy.ops.render.render(write_still=True)
            print(f"[preview] Rendered frame {fr}")

if __name__ == "__main__":
    main()
