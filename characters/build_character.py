"""Builds one rigged, animated character GLB from a JSON spec, using MPFB (MakeHuman for Blender) and the
Quaternius Universal Animation Library moves. Run with Blender's Python (bpy) after MPFB is installed:
    python build_character.py <spec.json> <ual.glb> <out.glb>
Everything it uses is CC0. Output is CC0-clean too (see MPFB's LICENSE.md, section D)."""
import bpy, sys, json, os, addon_utils, importlib
from mathutils import Matrix, Vector, Quaternion

spec_path, ual_path, out_path = sys.argv[-3:]
spec = json.load(open(spec_path))
spec_dir = os.path.dirname(os.path.abspath(spec_path))

addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
def imp(mod, key):
    for m in list(sys.modules):
        if m.endswith(mod): return getattr(importlib.import_module(m), key)
    raise ValueError(f"{mod} is not loaded; is MPFB installed?")
HumanService = imp("mpfb.services.humanservice", "HumanService")
AssetService = imp("mpfb.services.assetservice", "AssetService")
TargetService = imp("mpfb.services.targetservice", "TargetService")
HOP = imp("mpfb.entities.objectproperties", "HumanObjectProperties")
ExportService = imp("mpfb.services.exportservice", "ExportService")
ObjectService = imp("mpfb.services.objectservice", "ObjectService")

bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)

# 1. Body
base = HumanService.create_human()
for k, v in spec.get("body", {}).items():
    HOP.set_value(k, float(v), entity_reference=base)
TargetService.reapply_macro_details(base)
for target, weight in spec.get("targets", {}).items():
    TargetService.load_target(base, AssetService.find_asset_absolute_path(target, asset_subdir="targets") or target, weight=weight)
HumanService.set_character_skin(AssetService.find_asset_absolute_path(spec["skin"], asset_subdir="skins"), base, skin_type="GAMEENGINE")
HumanService.add_builtin_rig(base, "game_engine")
for sub, fname, atype in [("eyes", "low-poly.mhclo", "Eyes"), ("eyebrows", spec.get("eyebrows", "eyebrow001.mhclo"), "Eyebrows"),
                          ("eyelashes", "eyelashes01.mhclo", "Eyelashes"), ("hair", spec["hair"], "Hair")] + \
                         [("clothes", c, "Clothes") for c in spec["clothes"]]:
    p = AssetService.find_asset_absolute_path(fname, asset_subdir=sub)
    if p is None: raise SystemExit(f"Asset {sub}/{fname} not found")
    HumanService.add_mhclo_asset(p, base, asset_type=atype, material_type="GAMEENGINE")

# 2. Copy for export: bake the clothing masks, drop helper geometry, no subdivision (keeps the low-poly game look)
root = ExportService.create_character_copy(base, name_suffix="_export")
ebase = ObjectService.find_object_of_type_amongst_nearest_relatives(root, "Basemesh")
ExportService.bake_modifiers_remove_helpers(ebase, bake_masks=True, bake_subdiv=False, remove_helpers=True, also_proxy=True)
rig = root if root.type == 'ARMATURE' else next(o for o in bpy.data.objects if o.type == 'ARMATURE' and o.name.endswith("_export"))
meshes = [o for o in ObjectService.get_list_of_children(rig) if o.type == 'MESH']
for o in meshes:
    for m in list(o.modifiers):
        if m.type == 'SUBSURF': o.modifiers.remove(m)

# 3. Textures: swap in recoloured / printed textures from the spec, then shrink everything for size and the PS2 look
for orig, new in spec.get("textures", {}).items():
    hit = [im for im in bpy.data.images if os.path.basename(im.filepath or "") == orig]
    if not hit: raise SystemExit(f"No image named {orig} to replace")
    for im in hit:
        im.filepath = os.path.join(spec_dir, new); im.reload()
maxsize = spec.get("texture_size", 1024)
for im in bpy.data.images:
    if im.size[0] > maxsize: im.scale(maxsize, maxsize)

# Transparency: hair, eyebrows and eyelashes get a cut-out (glTF MASK), everything else is solid. Left as MPFB makes them,
# every material exports as see-through (BLEND), and web renderers then draw the face parts in the wrong order.
cutout = {os.path.splitext(f)[0] for f in (spec["hair"], spec.get("eyebrows", "eyebrow001.mhclo"), "eyelashes01.mhclo")}
for o in meshes:
    for slot in o.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes: continue
        bsdf = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bsdf is None: continue
        alpha = bsdf.inputs["Alpha"]
        links = list(alpha.links)
        if any(mat.name.endswith(c) or c in o.name for c in cutout) and links:
            src_socket = links[0].from_socket
            for l in links: mat.node_tree.links.remove(l)
            rnd = mat.node_tree.nodes.new("ShaderNodeMath"); rnd.operation = 'ROUND'
            mat.node_tree.links.new(src_socket, rnd.inputs[0]); mat.node_tree.links.new(rnd.outputs[0], alpha)
        else:
            for l in links: mat.node_tree.links.remove(l)
            alpha.default_value = 1.0

# 4. Moves: retarget the Universal Animation Library clips onto the game_engine rig
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=ual_path)
src = next(o for o in set(bpy.data.objects) - before if o.type == 'ARMATURE')
for o in set(bpy.data.objects) - before:
    if o is not src: bpy.data.objects.remove(o)

MAP = {"DEF-hips": "pelvis", "DEF-spine.001": "spine_01", "DEF-spine.002": "spine_02", "DEF-spine.003": "spine_03",
       "DEF-neck": "neck_01", "DEF-head": "head"}
for s, t in [("shoulder", "clavicle"), ("upper_arm", "upperarm"), ("forearm", "lowerarm"), ("hand", "hand"),
             ("thigh", "thigh"), ("shin", "calf"), ("foot", "foot"), ("toe", "ball")]:
    for S, T in (("L", "l"), ("R", "r")): MAP[f"DEF-{s}.{S}"] = f"{t}_{T}"
for f in ("index", "middle", "ring", "pinky"):
    for i in (1, 2, 3):
        for S, T in (("L", "l"), ("R", "r")): MAP[f"DEF-f_{f}.0{i}.{S}"] = f"{f}_0{i}_{T}"
for i in (1, 2, 3):
    for S, T in (("L", "l"), ("R", "r")): MAP[f"DEF-thumb.0{i}.{S}"] = f"thumb_0{i}_{T}"
TMAP = {t: s for s, t in MAP.items() if t in rig.data.bones and s in src.data.bones}

sw, tw = src.matrix_world, rig.matrix_world
def rest_rot(obj, b): return (obj.matrix_world.to_3x3() @ b.matrix_local.to_3x3()).normalized()
order = []  # target bones, parents first
def walk(b):
    order.append(b)
    for c in b.children: walk(c)
for b in rig.data.bones:
    if b.parent is None: walk(b)

# Align the target's rest pose to the source's rest pose (T vs A pose), bone direction by bone direction
aligned = {b.name: rest_rot(rig, b) for b in order}
def descendants(b):
    for c in b.children:
        yield c; yield from descendants(c)
for b in order:
    if b.name not in TMAP: continue
    sb = src.data.bones[TMAP[b.name]]
    dt = aligned[b.name] @ Vector((0, 1, 0)); ds = rest_rot(src, sb) @ Vector((0, 1, 0))
    q = dt.rotation_difference(ds).to_matrix()
    aligned[b.name] = q @ aligned[b.name]
    for d in descendants(b): aligned[d.name] = q @ aligned[d.name]

src_rest = {s: rest_rot(src, src.data.bones[s]) for s in TMAP.values()}
hip_s = (sw @ src.data.bones["DEF-hips"].head_local)
hip_t = (tw @ rig.data.bones["pelvis"].head_local)
ratio = hip_t.z / hip_s.z
scene = bpy.context.scene
src.animation_data_create(); rig.animation_data_create()
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'

wanted = spec.get("moves") or [a.name for a in bpy.data.actions]
src_actions = {a.name: a for a in bpy.data.actions}
made = []
for name in wanted:
    sa = src_actions.get(name)
    if sa is None: raise SystemExit(f"No move named {name} in the animation library")
    src.animation_data.action = sa
    if hasattr(src.animation_data, "action_slot") and sa.slots: src.animation_data.action_slot = sa.slots[0]
    ta = bpy.data.actions.new(name); ta.use_fake_user = True
    rig.animation_data.action = ta
    f0, f1 = int(round(sa.frame_range[0])), int(round(sa.frame_range[1]))
    for f in range(f0, f1 + 1):
        scene.frame_set(f)
        world = {}
        for b in order:
            if b.name in TMAP:
                spb = src.pose.bones[TMAP[b.name]]
                pose_w = (sw.to_3x3() @ spb.matrix.to_3x3()).normalized()
                world[b.name] = pose_w @ src_rest[TMAP[b.name]].inverted() @ aligned[b.name]
            else:
                parent_delta = (world[b.parent.name] @ rest_rot(rig, b.parent).inverted()) if b.parent else Matrix.Identity(3)
                world[b.name] = parent_delta @ rest_rot(rig, b)
            pb = rig.pose.bones[b.name]
            rest_local = (rest_rot(rig, b.parent).inverted() @ rest_rot(rig, b)) if b.parent else rest_rot(rig, b)
            parent_w = world[b.parent.name] if b.parent else tw.to_3x3()
            basis = rest_local.inverted() @ parent_w.inverted() @ world[b.name]
            pb.rotation_quaternion = basis.to_quaternion()
            pb.keyframe_insert("rotation_quaternion", frame=f, group=b.name)
        hs = sw @ src.pose.bones["DEF-hips"].head
        d = (hs - hip_s) * ratio
        pp = rig.pose.bones["pelvis"]
        pp.location = rest_rot(rig, rig.data.bones["pelvis"]).inverted() @ d
        pp.keyframe_insert("location", frame=f, group="pelvis")
    track = rig.animation_data.nla_tracks.new(); track.name = name
    track.strips.new(name, f0, ta)
    rig.animation_data.action = None
    made.append(name)
    print(f"MOVE {name}: frames {f0}-{f1}")
bpy.data.objects.remove(src)

# 5. Export
for o in bpy.data.objects: o.select_set(False)
rig.select_set(True)
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = rig
rig.name = spec.get("name", "Character")
bpy.ops.export_scene.gltf(filepath=out_path, export_format='GLB', use_selection=True, export_animations=True,
                          export_animation_mode='NLA_TRACKS', export_image_format='JPEG', export_yup=True)
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
print(f"WROTE {out_path} {os.path.getsize(out_path)//1024} KB, {tris} triangles, moves: {', '.join(made)}")
