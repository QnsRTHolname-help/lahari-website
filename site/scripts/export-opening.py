"""Bakes the light of the opening into public/opening/opening.glb: walnut doors, then a room that fills up piece by piece.

  python scripts/export-opening.py          (bpy 5, CPU is enough; needs npx for the meshopt step)
  python scripts/export-opening.py draft    small noisy maps, in a minute or two

Bakes are kept in scripts/.room/opening/, so an interrupted run carries on.

Each named node (hall, door_left, ..., plant) holds the origin; its one child "<name>_mesh" holds the geometry,
which keeps the origins exact through mesh quantization. Materials are unlit.
public/opening/shell-empty.webp is a second map for `shell`: same UV, not flipped (glTF convention).
"""

import hashlib
import itertools
import math
import os
import subprocess
import sys
import time

import bpy
import bmesh  # only importable after bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

# The room and the doors, without the video's camera move.
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "render-doors.py"), encoding="utf-8") as source:
    code = source.read().split("# ---------- the move")[0]
room_code, doors_code = code.split("# ---------- the doors ----------")
exec(room_code)
room_objects = set(stage_of)
exec(doors_code)
bpy.context.view_layer.update()
door_objects = set(stage_of) - room_objects

WORK = os.path.join(TMP, "opening")
TARGET = os.path.join(ROOT, "public", "opening")
os.makedirs(WORK, exist_ok=True)
os.makedirs(TARGET, exist_ok=True)

ROOM = ["bare", "shell", "light", "rug", "sofa", "table", "sideboard", "art", "chair", "plant"]
NAMES = ["hall", "door_left", "door_right", *ROOM]
STATIC = ("hall", "bare", "shell")
SIZE = dict(hall=1024, door_left=1024, door_right=1024, bare=1024, shell=2048, light=256, rug=1024, sofa=1024, table=512, sideboard=1024, art=512, chair=1024, plant=1024)
QUALITY = dict(hall=76, door_left=76, door_right=76, bare=74, shell=70, rug=58, plant=64)
SAMPLES = 8 if DRAFT else 64

# ---------- which object goes where ----------


def bounds(objs):
    points = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    return Vector(map(min, zip(*points))), Vector(map(max, zip(*points)))


def group_of(o):
    first, last = stage_of[o], stage_until[o]
    low, high = bounds([o])
    if o in door_objects:
        if o.parent:
            return ["door_left" if o.parent.location.x < 0 else "door_right"]
        return ["hall"]
    if o.name.startswith("box") and low.x < -HALF - 0.6 and high.z > 3:
        return ["bare", "shell"]  # the sky outside the window
    if first == 1:
        return ["bare"] if last == 1 else []
    if first == 3:
        cove = high.x - low.x > 3  # stays on the wall, not part of the pendant
        return ["shell" if cove else "light"]
    if first == 7:
        return ["art" if low.y > -0.08 and low.z > 0.9 else "sideboard"]
    if first == 8:
        return ["plant" if (low.x + high.x) < 0 else "chair"]
    return [{2: "shell", 4: "rug", 5: "sofa", 6: "table"}[first]]


meshes = [o for o in stage_of if o.type == "MESH"]
lights = [o for o in stage_of if o.type == "LIGHT"]
members = {n: [] for n in NAMES}
for o in sorted(meshes, key=lambda o: o.name):
    for n in group_of(o):
        members[n].append(o)

# ---------- materials keep their texture space when objects are joined ----------

for mat in bpy.data.materials:
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    for node in [n for n in nodes if n.type == "TEX_COORD"]:
        attribute = nodes.new("ShaderNodeAttribute")
        attribute.attribute_name = "obj"
        for link_ in list(node.outputs["Object"].links):
            links.new(attribute.outputs["Vector"], link_.to_socket)
    for node in [n for n in nodes if n.type == "TEX_IMAGE"]:
        uv_map = nodes.new("ShaderNodeUVMap")
        uv_map.uv_map = "UVMap"
        links.new(uv_map.outputs["UV"], node.inputs["Vector"])

# ---------- one light mesh per group ----------

for o in meshes:
    for mod in o.modifiers:
        if mod.type == "BEVEL":
            mod.segments = 2 if o in door_objects or mod.width > 0.009 else 1
        if mod.type == "SUBSURF" and o.name.startswith("cushion"):
            mod.levels = mod.render_levels = 0
depsgraph = bpy.context.evaluated_depsgraph_get()


def ratio(o, name):
    """How much of an object's triangles to keep."""
    kind = o.name.split(".")[0]
    if kind == "cushion":
        return 0.65
    if kind == "leaflet":
        return 0.6
    if kind == "tube":
        return {"chair": 0.8, "plant": 0.8, "sideboard": 0.9, "rug": 1, "light": 0.7}.get(name, 0.7)
    if kind in ("lathe", "throw", "curtain"):
        return 0.55
    return 1


def bisect(bm, step=0.4):
    """Cut big faces up, so the parts nobody sees can go. Also cut along the room's inner planes: what runs on
    behind a wall or under the floor would bake black and bleed into the corner."""
    low = Vector(map(min, zip(*(v.co for v in bm.verts))))
    high = Vector(map(max, zip(*(v.co for v in bm.verts))))
    inner = ([-HALF, HALF], [0, *WINDOW[:2]], [0, CEIL, *WINDOW[2:]])
    for axis in range(3):
        grid = [k * step + 0.013 for k in range(math.floor(low[axis] / step) - 1, math.ceil(high[axis] / step) + 1)]
        for at in grid + inner[axis]:
            if low[axis] + 1e-3 < at < high[axis] - 1e-3:
                normal = Vector((0, 0, 0))
                normal[axis] = 1
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=normal * at, plane_no=normal)


def realise(o, name):
    part = o.copy()
    part.data = o.data.copy()
    scene.collection.objects.link(part)
    part.parent = None
    part.matrix_world = o.matrix_world
    if ratio(o, name) < 1:
        mod = part.modifiers.new("less", "DECIMATE")
        mod.ratio = ratio(o, name)
    depsgraph.update()
    data = bpy.data.meshes.new_from_object(part.evaluated_get(depsgraph))
    bpy.data.objects.remove(part)
    co = np.empty(len(data.vertices) * 3, np.float32)
    data.vertices.foreach_get("co", co)
    data.attributes.new("obj", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", co)
    data.transform(o.matrix_world)
    if name in STATIC and o.name.startswith("box") and data.vertices[0].co.x < -HALF - 0.6:
        # The sky stops short of what the window shows from the camera path: stretch its far end.
        for v in data.vertices:
            if v.co.y > 0:
                v.co.y = 1.6
    if o.name.startswith("arch"):
        data.flip_normals()  # it faces the wall, and would bake black
    # thin: seen from both sides. under: the dark boards below the floor's joints.
    thin = o.name.split(".")[0] in ("leaflet", "curtain", "arch", "disc")
    under = name == "shell" and o.data.materials[0] is charcoal
    for key, value in (("thin", thin), ("under", under)):
        data.attributes.new(key, "BOOLEAN", "FACE").data.foreach_set("value", [value] * len(data.polygons))
    if name in STATIC and max(p.area for p in data.polygons) > 0.2:
        bm = bmesh.new()
        bm.from_mesh(data)
        if under:
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < 0.5], context="FACES")
        else:
            bisect(bm)
        bm.to_mesh(data)
        bm.free()
    new = bpy.data.objects.new("part", data)
    scene.collection.objects.link(new)
    return new


def join(name):
    parts = [realise(o, name) for o in members[name]]
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = parts[0]
    obj.name = obj.data.name = name + "_mesh"
    return obj


full = {n: join(n) for n in NAMES}
for o in meshes:
    bpy.data.objects.remove(o)

# ---------- drop what the camera path can never see ----------

PATH_X, PATH_Z = (-0.6, -0.3, 0.0, 0.3, 0.6), (1.3, 1.5, 1.7)
PATH_Y = (-9.75, -8.4, -7.4, -6.8, -6.35, -6.07, -5.6, -5.05, -4.4, -3.8)
cameras = [Vector(p) for p in itertools.product(PATH_X, PATH_Y, PATH_Z)]
# The middle first: most faces are seen from there, so most tests end early.
cameras.sort(key=lambda c: (abs(c.x), abs(c.z - 1.5)))
corners = [Vector(p) for p in itertools.product((-0.6, 0.6), (-9.75, -3.8), (1.3, 1.7))]


def samples(points, spacing):
    """Points spread over a face, a little inside its edges."""
    for i in range(1, len(points) - 1):
        a, b, c = points[0], points[i], points[i + 1]
        centre = (a + b + c) / 3
        yield centre
        n = min(24, max(1, math.ceil(max((b - a).length, (c - a).length, (c - b).length) / spacing)))
        for u in range(n + 1):
            for v in range(n + 1 - u):
                p = a + (b - a) * (u / n) + (c - a) * (v / n)
                yield p.lerp(centre, 0.02)


def seen(tree, points, views, spacing, framed=False):
    for p in samples(points, spacing):
        for c in views(p):
            d = p - c
            length = d.length
            # Above or below the picture, with room for a wider lens: never seen.
            if framed and not -0.85 * d.y <= d.z <= 0.7 * d.y:
                continue
            hit = tree.ray_cast(c, d / length, length + 0.01)
            if hit[0] is None or hit[3] > length - 0.0015:
                return True
    return False


def tree_of(objs):
    verts, faces = [], []
    for o in objs:
        base = len(verts)
        verts += [v.co.copy() for v in o.data.vertices]
        faces += [[base + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(verts, faces)


def leaf_views(side):
    """The camera path as the turning leaf sees it, and mirrored: both its sides stay."""
    hinge = Vector((side * W, Y, 0))
    out = []
    for turn in (0, 20, 40, 60, 80, 100, 110):
        back = Matrix.Rotation(math.radians(turn * side), 3, "Z")
        for c in (Vector(p) for p in itertools.product((-0.6, 0, 0.6), (-9.75, -8, -7, -6.4, -5.5, -3.8), (1.3, 1.7))):
            local = back @ (c - hinge) + hinge
            out += [local, Vector((local.x, 2 * Y - local.y, local.z))]
    return out


def cull(obj, name):
    data = obj.data
    thin = np.empty(len(data.polygons), bool)
    under = thin.copy()
    data.attributes["thin"].data.foreach_get("value", thin)
    data.attributes["under"].data.foreach_get("value", under)
    co = [v.co.copy() for v in data.vertices]
    # The ray casts take minutes: kept, as long as the mesh is the same.
    stamp = hashlib.sha1(np.array(co, np.float32).round(4).tobytes()).hexdigest()[:10]
    cache = os.path.join(WORK, f"cull-{name}-{stamp}.npy")
    if os.path.exists(cache):
        return remove(data, np.load(cache))
    if name in STATIC:
        tree = tree_of([full[name]] + ([full["hall"]] if name != "hall" else []))
    elif name.startswith("door"):
        tree = tree_of([obj])
        views = leaf_views(-1 if name == "door_left" else 1)
    drop = []
    for p in data.polygons:
        points = [co[i] for i in p.vertices]
        if name in STATIC:
            keep = under[p.index] or seen(tree, points, lambda s: (c for c in cameras if c.y < s.y), 0.035, framed=True)
        elif name.startswith("door"):
            keep = seen(tree, points, lambda s: views, 0.02)
        else:
            # Furniture moves: only faces turned away from every camera point go.
            keep = thin[p.index] or any(p.normal.dot(c - v) > -0.05 for c in corners for v in points)
        if not keep:
            drop.append(p.index)
    np.save(cache, np.array(drop, int))
    remove(data, drop)


def remove(data, drop):
    bm = bmesh.new()
    bm.from_mesh(data)
    bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.faces[i] for i in drop], context="FACES")
    bm.to_mesh(data)
    bm.free()


def weld(data):
    """Walls built of several boxes become one surface, with no seam in the map."""
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.to_mesh(data)
    bm.free()


def unwrap(obj):
    data = obj.data
    layer = data.uv_layers.new(name="bake")
    data.uv_layers.active = layer
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0, margin_method="FRACTION")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    # The boards under the floor show only in the joints: next to no texels.
    under = np.empty(len(data.polygons), bool)
    data.attributes["under"].data.foreach_get("value", under)
    uv = data.uv_layers["bake"].uv
    for p in data.polygons:
        if under[p.index]:
            centre = sum((uv[i].vector for i in p.loop_indices), Vector((0, 0))) / p.loop_total
            for i in p.loop_indices:
                uv[i].vector = centre.lerp(uv[i].vector, 0.08)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(margin_method="FRACTION", margin=1.5 / SIZE[obj.name[:-5]], rotate=True)
    bpy.ops.object.mode_set(mode="OBJECT")


baked = {}
for n in NAMES:
    obj = full[n].copy()
    obj.data = full[n].data.copy()
    obj.name = n + "_bake"
    scene.collection.objects.link(obj)
    cull(obj, n)
    if n in ("bare", "shell"):
        weld(obj.data)
    baked[n] = obj
    unwrap(obj)
    data = obj.data
    data.calc_loop_triangles()
    print(f"{n}: {len(data.loop_triangles)} triangles", flush=True)
print("total triangles:", sum(len(o.data.loop_triangles) for o in baked.values()), flush=True)

# ---------- bake ----------


def denoise(colour, albedo, normal, size):
    work = bpy.data.scenes.new("denoise")
    work.render.resolution_x = work.render.resolution_y = size
    work.render.compositor_device = "CPU"  # no GPU needed
    work.render.image_settings.file_format = "OPEN_EXR"
    work.render.image_settings.color_depth = "32"
    tree = bpy.data.node_groups.new("denoise", "CompositorNodeTree")
    work.compositing_node_group = tree
    node = tree.nodes.new("CompositorNodeDenoise")
    for socket, image in (("Image", colour), ("Albedo", albedo), ("Normal", normal)):
        source = tree.nodes.new("CompositorNodeImage")
        source.image = image
        tree.links.new(source.outputs["Image"], node.inputs[socket])
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    out = tree.nodes.new("NodeGroupOutput")
    tree.links.new(node.outputs["Image"], out.inputs[0])
    camera = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    work.collection.objects.link(camera)
    work.camera = camera
    work.render.filepath = os.path.join(WORK, "denoised.exr")
    bpy.ops.render.render(write_still=True, scene=work.name)
    result = bpy.data.images.load(work.render.filepath)
    pixels = np.empty(size * size * 4, np.float32)
    result.pixels.foreach_get(pixels)
    bpy.data.images.remove(result)
    bpy.data.scenes.remove(work)
    bpy.data.node_groups.remove(tree)
    return pixels


def bake_pass(obj, size, kind, count, name):
    image = bpy.data.images.new(name, size, size, alpha=True, float_buffer=True)
    added = []
    for mat in obj.data.materials:
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        mat.node_tree.nodes.active = node
        added.append((mat, node))
    scene.cycles.samples = count
    extra = {"pass_filter": {"COLOR"}} if kind == "DIFFUSE" else {}
    bpy.ops.object.bake(type=kind, margin=max(4, size // 128), margin_type="EXTEND", use_clear=True, **extra)
    for mat, node in added:
        mat.node_tree.nodes.remove(node)
    return image


def bake(key, name, state, eye):
    """One display-ready map of `name` with the scene at `state`; returns the WebP path."""
    obj, size = baked[name], SIZE[name] // (4 if DRAFT else 1)
    room = name in ROOM
    for o in lights:
        o.hide_render = not (stage_of[o] <= state <= stage_until[o]) or (room and o in door_objects)
    for n in NAMES:
        if n == "bare":
            shown = state == 1
        elif n in ROOM:
            first = dict(shell=2, light=3, rug=4, sofa=5, table=6, sideboard=7, art=7, chair=8, plant=8)[n]
            shown = first <= state
        else:
            shown = not room
        full[n].hide_render = not shown or n == name
        baked[n].hide_render = n != name
    cam.location = eye
    uv = np.empty(len(obj.data.loops) * 2, np.float32)
    obj.data.uv_layers["bake"].uv.foreach_get("vector", uv)
    stamp = hashlib.sha1(uv.round(4).tobytes() + f"{size} {SAMPLES} {state}".encode()).hexdigest()[:10]
    cache = os.path.join(WORK, f"{key}-{stamp}.npy")
    if os.path.exists(cache):
        pixels = np.load(cache)
    else:
        start = time.time()
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        scene.cycles.use_denoising = False
        colour = bake_pass(obj, size, "COMBINED", SAMPLES, "colour")
        albedo = bake_pass(obj, size, "DIFFUSE", 8, "albedo")
        normal = bake_pass(obj, size, "NORMAL", 1, "normal")
        pixels = denoise(colour, albedo, normal, size)
        for image in (colour, albedo, normal):
            bpy.data.images.remove(image)
        np.save(cache, pixels)
        print(f"baked {key} {size}px in {time.time() - start:.0f} s", flush=True)
    image = bpy.data.images.new(key, size, size, alpha=True, float_buffer=True)
    pixels[3::4] = 1
    image.pixels.foreach_set(pixels)
    path = os.path.join(WORK, f"{key}.webp")
    settings.file_format, settings.color_mode, settings.quality = "WEBP", "RGB", QUALITY.get(key.split("-")[0], 68)
    image.save_render(path, scene=scene)
    bpy.data.images.remove(image)
    return path


scene.render.bake.view_from = "ACTIVE_CAMERA"
scene.cycles.adaptive_threshold = 0.015
began = time.time()
maps = {}
for n in NAMES:
    state = 1 if n == "bare" else 8
    eye = (0, -5.05, 1.5) if n in ROOM else (0, -9.75, 1.46)
    maps[n] = bake(n, n, state, eye)
empty = bake("shell-empty", "shell", 3, (0, -5.05, 1.5))
print(f"bake time: {time.time() - began:.0f} s", flush=True)

# ---------- export ----------

for o in list(scene.collection.objects):
    if o not in baked.values():
        bpy.data.objects.remove(o)


def origin(name, obj):
    low, high = bounds([obj])
    mid = (low + high) / 2
    if name in STATIC:
        return Vector((0, 0, 0))
    if name.startswith("door"):
        return Vector((W if name == "door_right" else -W, Y, 0))
    if name == "light":
        return Vector((PX, PY, CEIL))
    if name == "art":
        return Vector((mid.x, 0, mid.z))
    return Vector((mid.x, mid.y, 0))


bpy.context.view_layer.update()
for n in NAMES:
    obj = baked[n]
    data = obj.data
    for layer in [u.name for u in data.uv_layers if u.name != "bake"]:
        data.uv_layers.remove(data.uv_layers[layer])
    for key in ("obj", "thin", "under"):
        data.attributes.remove(data.attributes[key])
    mat = bpy.data.materials.new(n)
    mat.use_nodes = True
    mat.use_backface_culling = False
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = bpy.data.images.load(maps[n])
    texture.image.name = n
    # Colour straight into the output is what the exporter reads as unlit.
    background = nodes.new("ShaderNodeBackground")
    links.new(texture.outputs["Color"], background.inputs["Color"])
    links.new(background.outputs[0], nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    data.materials.clear()
    data.materials.append(mat)
    for p in data.polygons:
        p.material_index = 0
    at = origin(n, obj)
    data.transform(Matrix.Translation(-at))
    node = bpy.data.objects.new(n, None)
    scene.collection.objects.link(node)
    node.location = at
    obj.name = data.name = n + "_mesh"
    obj.parent = node

raw = os.path.join(WORK, "raw.glb")
glb = os.path.join(TARGET, "opening.glb")
bpy.ops.export_scene.gltf(filepath=raw, export_format="GLB", export_yup=True, export_normals=False, export_animations=False, export_image_format="AUTO")
subprocess.run(["npx", "--yes", "@gltf-transform/cli", "meshopt", raw, glb, "--level", "high", "--quantize-texcoord", "14"], check=True)
second = os.path.join(TARGET, "shell-empty.webp")
with open(empty, "rb") as source, open(second, "wb") as out:
    out.write(source.read())
for path in (glb, second):
    print(f"{os.path.basename(path)}: {os.path.getsize(path) / 1024:.0f} KB")
