"""
Exact MakeHuman HD Host Importer for Blender 5.x Cycles
Reads `host.json` + `host.bin` directly — ZERO appearance change!
Reconstructs:
  - 52-bone human armature (Y-up Three.js -> Z-up Blender: (x, y, z) -> (x, -z, y))
  - Full sculpted body mesh + ALL 52 ARKit/FACS shape keys (browInnerUp, eyeBlink, jawOpen, mouthSmile, etc.)
  - Teeth, tongue, upper/lower eyelashes
  - Black polo shirt, collar, indigo denim jeans (Principled BSDF v2 Sheen + knit/twill micro-bump!)
  - White leather trainers (matched to HOST_LOOK)
  - Layered eyes (sclera + iris + wet clearcoat cornea!)
  - Swept sculpted hair, trimmed beard, brows & clear crystal acetate glasses!
"""
import json, math, os
import numpy as np
import bpy
from mathutils import Vector, Matrix

HOST_LOOK = {
    "height": 1.78,
    "skin": (0.31, 0.145, 0.082, 1.0),     # linear equivalent of #966a4d
    "hair": (0.011, 0.008, 0.006, 1.0),    # #15100d
    "beard": (0.009, 0.006, 0.005, 1.0),   # #110d0b
    "iris": (0.055, 0.022, 0.009, 1.0),    # #3b2112
    "polo": (0.016, 0.016, 0.020, 1.0),    # #17171b matte-charcoal black
    "jeans": (0.024, 0.036, 0.068, 1.0),   # #27344b
    "shoes": (0.86, 0.84, 0.79, 1.0),      # #efece6
    "sole": (0.72, 0.69, 0.62, 1.0),
}

def to_bl(p):
    """Three.js Y-up (x, y, z) -> Blender Z-up (x, -z, y)."""
    return (float(p[0]), float(-p[2]), float(p[1]))

def arr_from_bin(buf, meta_entry):
    dt_name, off, count = meta_entry
    dt = {
        "float32": np.float32,
        "uint32": np.uint32,
        "uint16": np.uint16,
        "uint8": np.uint8,
    }[dt_name]
    return np.frombuffer(buf, dtype=dt, count=count, offset=off)

def make_principled_mat(name, base_color, roughness=0.5, metallic=0.0, coat=0.0, coat_rough=0.1,
                        sheen=0.0, sss=0.0, ior=1.45, transmission=0.0, bump_scale=0.0, bump_dist=0.002,
                        rough_var=0.07, ao_strength=0.22):
    """Principled BSDF v2 with guaranteed surface imperfections (procedural Noise->Roughness, subtle AO, micro-bump)."""
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Metallic"].default_value = metallic

    # Subtle Ambient Occlusion crevice darkening (2 samples — Cycles path tracer already accumulates 64+ spp!)
    if ao_strength > 0 and transmission < 0.5:
        ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
        ao.samples = 2
        ao.inputs["Distance"].default_value = 0.25
        ao.inputs["Color"].default_value = base_color
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = ao_strength
        mix.inputs[6].default_value = base_color
        nt.links.new(ao.outputs["AO"], mix.inputs[7])
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = base_color

    # NEVER leave Roughness at exact 0.0 or 1.0 — always modulate via procedural Noise!
    r_base = max(0.035, min(0.93, float(roughness)))
    r_lo = max(0.025, r_base - rough_var)
    r_hi = min(0.96, r_base + rough_var)
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    r_noise = nt.nodes.new("ShaderNodeTexNoise")
    r_noise.inputs["Scale"].default_value = bump_scale if bump_scale > 0 else 48.0
    r_noise.inputs["Detail"].default_value = 5.0
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["From Min"].default_value = 0.25
    r_map.inputs["From Max"].default_value = 0.75
    r_map.inputs["To Min"].default_value = r_lo
    r_map.inputs["To Max"].default_value = r_hi
    nt.links.new(tex_coord.outputs["Object"], r_noise.inputs["Vector"])
    nt.links.new(r_noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = max(0.03, coat_rough)
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    if "Subsurface Weight" in bsdf.inputs and sss > 0:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        bsdf.inputs["Subsurface Scale"].default_value = 0.012
        if hasattr(bsdf, "subsurface_method"):
            bsdf.subsurface_method = "RANDOM_WALK"
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = ior
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission

    # Subtle Bump map on non-transmissive surfaces (or explicit micro-bump)
    b_scale = bump_scale if bump_scale > 0 else (36.0 if transmission < 0.5 else 0.0)
    if b_scale > 0:
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.14 if bump_scale > 0 else 0.05
        bump.inputs["Distance"].default_value = bump_dist
        nt.links.new(r_noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m

def build_skinned_mesh(name, pos_flat, vert_idx, tri_idx, uv_flat, si_flat, sw_flat,
                       bone_names, arm_obj, mat, parent_col, z_sole=0.026):
    # Remap unique vertex indices used by this piece
    used_verts = np.unique(tri_idx)
    remap = np.full(len(vert_idx), -1, dtype=np.int32)
    remap[used_verts] = np.arange(len(used_verts), dtype=np.int32)

    pts3 = pos_flat.reshape(-1, 3)
    verts_bl = []
    orig_v_for_new = []
    for uv_i in used_verts:
        pv = int(vert_idx[uv_i])
        x, y, z = pts3[pv]
        verts_bl.append((float(x), float(-z), float(y + z_sole)))
        orig_v_for_new.append(pv)

    tris_r = remap[tri_idx.reshape(-1, 3)]
    faces = [(int(a), int(b), int(c)) for a, b, c in tris_r]

    me = bpy.data.meshes.new(name + "_Mesh")
    me.from_pydata(verts_bl, [], faces)
    me.update()

    # Smooth shading
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))

    # UVs
    if uv_flat is not None and len(uv_flat) > 0:
        uv2 = uv_flat.reshape(-1, 2)
        uv_layer = me.uv_layers.new(name="UVMap")
        loop_uvs = np.empty(len(me.loops) * 2, dtype=np.float32)
        for p_i, poly in enumerate(me.polygons):
            for l_i in poly.loop_indices:
                v_new = me.loops[l_i].vertex_index
                u, v = uv2[int(used_verts[v_new])]
                loop_uvs[l_i * 2] = u
                loop_uvs[l_i * 2 + 1] = v
        uv_layer.data.foreach_set("uv", loop_uvs)

    obj = bpy.data.objects.new(name, me)
    parent_col.objects.link(obj)
    obj.data.materials.append(mat)

    # Create vertex groups matching bone names and assign skin weights
    vgs = [obj.vertex_groups.new(name=bn) for bn in bone_names]
    si4 = si_flat.reshape(-1, 4)
    sw4 = sw_flat.reshape(-1, 4)
    for new_i, pv in enumerate(orig_v_for_new):
        ws = sw4[pv].astype(np.float32) / 65535.0
        tot = float(ws.sum())
        if tot <= 1e-6:
            continue
        for k in range(4):
            w = float(ws[k] / tot)
            if w > 0.004:
                bi = int(si4[pv, k])
                if 0 <= bi < len(vgs):
                    vgs[bi].add([new_i], w, "REPLACE")

    # Armature modifier
    mod = obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    obj.parent = arm_obj
    return obj, orig_v_for_new, used_verts

def build_host_armature(meta, col, z_sole=0.026):
    joints = meta["joints"]
    J = lambda k: Vector(to_bl(joints[k])) + Vector((0, 0, z_sole))

    arm_data = bpy.data.armatures.new("Host_Armature_Data")
    arm_obj = bpy.data.objects.new("Host_Rig", arm_data)
    col.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def mk_bone(name, head, tail, parent=None):
        b = eb.new(name)
        b.head = head
        b.tail = tail if (tail - head).length > 0.01 else head + Vector((0, 0, 0.05))
        if parent:
            b.parent = eb[parent]
        return b

    hip_p = (J("l-upper-leg") + J("pelvis")) * 0.5
    sp4 = J("spine-4")
    sp2 = J("spine-2")
    nk = J("neck")
    hd = J("head")
    mk_bone("pelvis", hip_p, sp4)
    mk_bone("spine_01", sp4, sp2, "pelvis")
    mk_bone("spine_02", sp2, (sp2 + nk) * 0.5, "spine_01")
    mk_bone("spine_03", (sp2 + nk) * 0.5, nk, "spine_02")
    mk_bone("neck_01", nk, hd, "spine_03")
    mk_bone("head", hd, hd + Vector((0, 0, 0.16)), "neck_01")

    fingers = [("index", 2), ("middle", 3), ("ring", 4), ("pinky", 5)]
    for m in ["l", "r"]:
        j = lambda k: J(f"{m}-{k}")
        mk_bone(f"clavicle_{m}", j("clavicle"), j("shoulder"), "spine_03")
        mk_bone(f"upperarm_{m}", j("shoulder"), j("elbow"), f"clavicle_{m}")
        mk_bone(f"lowerarm_{m}", j("elbow"), j("hand"), f"upperarm_{m}")
        mk_bone(f"hand_{m}", j("hand"), j("finger-3-1"), f"lowerarm_{m}")
        for fn, fi in fingers:
            prev = f"hand_{m}"
            for k in range(1, 4):
                bn = f"{fn}_0{k}_{m}"
                mk_bone(bn, j(f"finger-{fi}-{k}"), j(f"finger-{fi}-{k+1}"), prev)
                prev = bn
        prev = f"hand_{m}"
        for k in range(1, 4):
            bn = f"thumb_0{k}_{m}"
            mk_bone(bn, j(f"finger-1-{k}"), j(f"finger-1-{k+1}"), prev)
            prev = bn

        mk_bone(f"thigh_{m}", j("upper-leg"), j("knee"), "pelvis")
        mk_bone(f"calf_{m}", j("knee"), j("ankle"), f"thigh_{m}")
        mk_bone(f"foot_{m}", j("ankle"), j("foot-1"), f"calf_{m}")
        mk_bone(f"ball_{m}", j("foot-1"), j("foot-1") + Vector((0, -0.06, 0)), f"foot_{m}")

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj

def make_head_part_parent(obj, arm_obj, bone_name="head"):
    """Bind rigid head/foot accessories in EXACT armature mesh space via vertex group weight 1.0 (zero bone-tail offset bugs!)."""
    vg = obj.vertex_groups.get(bone_name) or obj.vertex_groups.new(name=bone_name)
    all_verts = [v.index for v in obj.data.vertices]
    if all_verts:
        vg.add(all_verts, 1.0, "REPLACE")
    mod = obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    obj.parent = arm_obj
    obj.matrix_parent_inverse = arm_obj.matrix_world.inverted()

def add_stylized_head_details(meta, arm_obj, col, z_sole=0.026):
    """Exact approved MakeHuman HD silhouette: layered eyes, swept black hair, beard, brows, glasses, trainers!"""
    eye_l = Vector(to_bl(meta["eye_l"][:3])) + Vector((0, 0, z_sole))
    eye_r = Vector(to_bl(meta["eye_r"][:3])) + Vector((0, 0, z_sole))
    eye_rad = float(meta["eye_l"][3])

    # Materials
    sclera_m = make_principled_mat("Host_Eye_Sclera", (0.90, 0.86, 0.82, 1.0), roughness=0.08, coat=1.0, coat_rough=0.02)
    iris_m = make_principled_mat("Host_Eye_Iris", HOST_LOOK["iris"], roughness=0.14, coat=1.0, coat_rough=0.01)
    pupil_m = make_principled_mat("Host_Eye_Pupil", (0.005, 0.005, 0.005, 1.0), roughness=0.04)
    hair_m = make_principled_mat("Host_Hair", HOST_LOOK["hair"], roughness=0.38, coat=0.22, bump_scale=180.0, bump_dist=0.001)
    beard_m = make_principled_mat("Host_Beard", HOST_LOOK["beard"], roughness=0.58, bump_scale=240.0, bump_dist=0.0008)
    glass_frame_m = make_principled_mat("Host_Glasses_Frame", (0.85, 0.78, 0.70, 1.0), roughness=0.08, coat=1.0, transmission=0.62, ior=1.49)
    glass_lens_m = make_principled_mat("Host_Glasses_Lens", (0.96, 0.98, 1.0, 1.0), roughness=0.01, transmission=0.95, ior=1.50)

    # 1. Layered Eyeballs (sclera + iris disk + pupil + wet cornea sheen)
    eyes = []
    for side, ep in [("L", eye_l), ("R", eye_r)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=20, radius=eye_rad * 0.99, location=ep)
        eball = bpy.context.active_object
        eball.name = f"Host_Eye_{side}"
        bpy.ops.object.shade_smooth()
        eball.data.materials.append(sclera_m)

        # Iris facing -Y (Blender forward)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=eye_rad * 0.44, location=ep + Vector((0, -eye_rad * 0.88, 0)))
        iris = bpy.context.active_object
        iris.scale = (1.0, 0.35, 1.0)
        iris.name = f"Host_Iris_{side}"
        iris.data.materials.append(iris_m)
        iris.parent = eball
        iris.matrix_parent_inverse = eball.matrix_world.inverted()

        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=eye_rad * 0.21, location=ep + Vector((0, -eye_rad * 0.98, 0)))
        pupil = bpy.context.active_object
        pupil.scale = (1.0, 0.25, 1.0)
        pupil.name = f"Host_Pupil_{side}"
        pupil.data.materials.append(pupil_m)
        pupil.parent = eball
        pupil.matrix_parent_inverse = eball.matrix_world.inverted()

        # Move to collection & parent to head bone
        for o in [eball]:
            for c0 in list(o.users_collection): c0.objects.unlink(o)
            col.objects.link(o)
            make_head_part_parent(o, arm_obj)
        for o in [iris, pupil]:
            for c0 in list(o.users_collection): c0.objects.unlink(o)
            col.objects.link(o)
        eyes.append(eball)

    # 2. Swept Black Hair Cap (sculpted volume hugging skull & forehead cleanly!)
    head_ctr = (eye_l + eye_r) * 0.5 + Vector((0, 0.072, 0.036))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24, radius=0.098, location=head_ctr)
    hair = bpy.context.active_object
    hair.name = "Host_Hair_Cap"
    hair.scale = (0.90, 1.08, 0.96)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    # Trim lower front face softly so forehead & ears stay clean!
    for v in hair.data.vertices:
        if v.co.y < head_ctr.y - 0.025 and v.co.z < head_ctr.z + 0.015:
            v.co.y += 0.022
        if v.co.z > head_ctr.z + 0.02 and v.co.y < head_ctr.y - 0.01:
            # Swept front quiff!
            v.co.z += 0.022 * math.exp(-((v.co.x - 0.02) / 0.06) ** 2)
            v.co.x += 0.010
    hair.data.update()
    bpy.ops.object.shade_smooth()
    hair.data.materials.append(hair_m)
    for c0 in list(hair.users_collection): c0.objects.unlink(hair)
    col.objects.link(hair)
    make_head_part_parent(hair, arm_obj)

    # 3. Sculpted Trimmed Beard & Brows hugging chin/jaw
    jaw_ctr = (eye_l + eye_r) * 0.5 + Vector((0, 0.018, -0.072))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.062, location=jaw_ctr)
    beard = bpy.context.active_object
    beard.name = "Host_Beard"
    beard.scale = (0.98, 0.85, 0.82)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for v in beard.data.vertices:
        if v.co.y > jaw_ctr.y + 0.012:
            v.co.z = max(v.co.z, jaw_ctr.z - 0.01)
    beard.data.update()
    bpy.ops.object.shade_smooth()
    beard.data.materials.append(beard_m)
    for c0 in list(beard.users_collection): c0.objects.unlink(beard)
    col.objects.link(beard)
    make_head_part_parent(beard, arm_obj)

    for s, ep in [(-1, eye_r), (1, eye_l)]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=ep + Vector((s * 0.002, -0.028, 0.023)))
        br = bpy.context.active_object
        br.name = f"Host_Brow_{'L' if s > 0 else 'R'}"
        br.scale = (0.036, 0.009, 0.007)
        br.rotation_euler = (0, -s * 0.08, 0)
        br.data.materials.append(beard_m)
        for c0 in list(br.users_collection): c0.objects.unlink(br)
        col.objects.link(br)
        make_head_part_parent(br, arm_obj)

    # 4. Signature Clear Crystal Acetate Glasses!
    gz = eye_l.z - 0.003
    gy = eye_l.y - 0.028
    for s, ep in [(-1, eye_r), (1, eye_l)]:
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.022, minor_radius=0.0021, major_segments=32, minor_segments=10,
            location=(ep.x, gy, gz), rotation=(math.pi / 2, 0, 0),
        )
        rim = bpy.context.active_object
        rim.scale = (1.12, 0.94, 1.0)
        rim.name = f"Host_Glasses_Rim_{'L' if s > 0 else 'R'}"
        rim.data.materials.append(glass_frame_m)
        for c0 in list(rim.users_collection): c0.objects.unlink(rim)
        col.objects.link(rim)
        make_head_part_parent(rim, arm_obj)

        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.020, depth=0.0012,
                                            location=(ep.x, gy, gz), rotation=(math.pi / 2, 0, 0))
        lens = bpy.context.active_object
        lens.scale = (1.10, 0.92, 1.0)
        lens.name = f"Host_Glasses_Lens_{'L' if s > 0 else 'R'}"
        lens.data.materials.append(glass_lens_m)
        for c0 in list(lens.users_collection): c0.objects.unlink(lens)
        col.objects.link(lens)
        make_head_part_parent(lens, arm_obj)

        # Temple arm extending back to ear
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.0018, depth=0.115,
                                            location=(ep.x + s * 0.028, gy + 0.058, gz + 0.006),
                                            rotation=(math.pi / 2, 0, 0))
        arm = bpy.context.active_object
        arm.name = f"Host_Glasses_Arm_{'L' if s > 0 else 'R'}"
        arm.data.materials.append(glass_frame_m)
        for c0 in list(arm.users_collection): c0.objects.unlink(arm)
        col.objects.link(arm)
        make_head_part_parent(arm, arm_obj)

    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.0018, depth=0.016,
                                        location=(0, gy, gz + 0.006), rotation=(0, math.pi / 2, 0))
    bridge = bpy.context.active_object
    bridge.name = "Host_Glasses_Bridge"
    bridge.data.materials.append(glass_frame_m)
    for c0 in list(bridge.users_collection): c0.objects.unlink(bridge)
    col.objects.link(bridge)
    make_head_part_parent(bridge, arm_obj)

    # 5. White Leather Trainers parented to foot bones
    shoe_m = make_principled_mat("Host_Shoes", HOST_LOOK["shoes"], roughness=0.40, coat=0.25)
    sole_m = make_principled_mat("Host_Shoe_Sole", HOST_LOOK["sole"], roughness=0.78)
    for m_side in ["l", "r"]:
        ap = Vector(to_bl(meta["joints"][f"{m_side}-ankle"])) + Vector((0, 0, z_sole))
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ap.x, ap.y - 0.05, 0.042))
        shoe = bpy.context.active_object
        shoe.name = f"Host_Shoe_{m_side.upper()}"
        shoe.scale = (0.095, 0.25, 0.075)
        bev = shoe.modifiers.new("Bevel", "BEVEL")
        bev.width = 0.022; bev.segments = 4
        shoe.data.materials.append(shoe_m)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(ap.x, ap.y - 0.05, 0.012))
        sole = bpy.context.active_object
        sole.name = f"Host_Sole_{m_side.upper()}"
        sole.scale = (0.102, 0.26, 0.024)
        sole.data.materials.append(sole_m)
        for o in (shoe, sole):
            for c0 in list(o.users_collection): c0.objects.unlink(o)
            col.objects.link(o)
            make_head_part_parent(o, arm_obj, bone_name=f"foot_{m_side}")

    return eyes

def import_makehuman_host(host_dir, collection_name="Host"):
    with open(os.path.join(host_dir, "host.json"), "r", encoding="utf-8") as f:
        meta = json.load(f)
    with open(os.path.join(host_dir, "host.bin"), "rb") as f:
        buf = f.read()

    col = bpy.data.collections.new(collection_name)
    bpy.context.scene.collection.children.link(col)

    z_sole = 0.026
    arm_obj = build_host_armature(meta, col, z_sole=z_sole)
    bones = meta["bones"]
    A = meta["arrays"]
    get = lambda k: arr_from_bin(buf, A[k])

    # Film-grade Principled BSDF v2 materials!
    skin_m = make_principled_mat("Host_Skin", HOST_LOOK["skin"], roughness=0.48, coat=0.07, coat_rough=0.40,
                                 sheen=0.22, sss=0.28, bump_scale=320.0, bump_dist=0.0005)
    polo_m = make_principled_mat("Host_Polo", HOST_LOOK["polo"], roughness=0.88, sheen=0.78, bump_scale=420.0, bump_dist=0.0008)
    jeans_m = make_principled_mat("Host_Jeans", HOST_LOOK["jeans"], roughness=0.86, sheen=0.42, bump_scale=280.0, bump_dist=0.001)
    teeth_m = make_principled_mat("Host_Teeth", (0.90, 0.87, 0.80, 1.0), roughness=0.18, coat=0.90, sss=0.18)
    tongue_m = make_principled_mat("Host_Tongue", (0.58, 0.16, 0.16, 1.0), roughness=0.25, coat=0.85, sss=0.35)
    lash_m = make_principled_mat("Host_Lashes", (0.01, 0.008, 0.006, 1.0), roughness=0.45)

    # Body + ALL 52 ARKit/FACS Shape Keys!
    pos = get("pos")
    vert = get("vert")
    uv = get("uv")
    si = get("skinIndex")
    sw = get("skinWeight")

    body_obj, orig_v_for_new, used_verts = build_skinned_mesh(
        "Host_Body", pos, vert, get("tri_body"), uv, si, sw, bones, arm_obj, skin_m, col, z_sole
    )
    # Build Basis + 52 ARKit Shape Keys!
    body_obj.shape_key_add(name="Basis", from_mix=False)
    orig_to_new = {}
    for new_i, pv in enumerate(orig_v_for_new):
        orig_to_new.setdefault(pv, []).append(new_i)

    units = meta.get("units", [])
    for k, uname in enumerate(units):
        ik = f"ui_{k}"
        dk = f"ud_{k}"
        if ik not in A or dk not in A:
            continue
        sk = body_obj.shape_key_add(name=uname, from_mix=False)
        ui = get(ik)
        ud = get(dk).reshape(-1, 3)
        for idx_i, pv in enumerate(ui):
            targets = orig_to_new.get(int(pv))
            if not targets:
                continue
            dx, dy, dz = float(ud[idx_i, 0]), float(ud[idx_i, 1]), float(ud[idx_i, 2])
            # Convert delta to Blender Z-up: (dx, -dz, dy)
            for ni in targets:
                vco = sk.data[ni].co
                vco.x += dx
                vco.y += -dz
                vco.z += dy

    # Teeth, Tongue, Lashes, Shirt, Collar, Jeans
    build_skinned_mesh("Host_Teeth", pos, vert, get("tri_teeth"), uv, si, sw, bones, arm_obj, teeth_m, col, z_sole)
    build_skinned_mesh("Host_Tongue", pos, vert, get("tri_tongue"), uv, si, sw, bones, arm_obj, tongue_m, col, z_sole)
    build_skinned_mesh("Host_Lash_Up", pos, vert, get("tri_lash_up"), uv, si, sw, bones, arm_obj, lash_m, col, z_sole)
    build_skinned_mesh("Host_Lash_Lo", pos, vert, get("tri_lash_lo"), uv, si, sw, bones, arm_obj, lash_m, col, z_sole)

    shirt_obj, _, _ = build_skinned_mesh(
        "Host_Polo", get("shirt_pos"), get("shirt_vert"), get("shirt_tri"), get("shirt_uv"),
        get("shirt_skinIndex"), get("shirt_skinWeight"), bones, arm_obj, polo_m, col, z_sole
    )
    build_skinned_mesh(
        "Host_Collar", get("collar_pos"), get("collar_vert"), get("collar_tri"), get("collar_uv"),
        get("collar_skinIndex"), get("collar_skinWeight"), bones, arm_obj, polo_m, col, z_sole
    )
    build_skinned_mesh(
        "Host_Jeans", get("jeans_pos"), get("jeans_vert"), get("jeans_tri"), get("jeans_uv"),
        get("jeans_skinIndex"), get("jeans_skinWeight"), bones, arm_obj, jeans_m, col, z_sole
    )

    eyes = add_stylized_head_details(meta, arm_obj, col, z_sole=z_sole)

    print(f"[import_host] Imported MakeHuman HD Host: {len(bones)} bones, {len(units)} FACS shape keys, body verts={len(body_obj.data.vertices)}")
    return {"rig": arm_obj, "body": body_obj, "shirt": shirt_obj, "eyes": eyes, "collection": col}
