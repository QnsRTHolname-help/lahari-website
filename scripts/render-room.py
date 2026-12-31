"""Renders the home page room scene into public/room-layers. Everything is modelled here; nothing is downloaded.

  blender --background --python scripts/render-room.py            full render and export
  blender --background --python scripts/render-room.py -- draft   one quick full-room PNG in scripts/.room/

Each stage is rendered with everything up to it; a layer is what changed, so stacking the layers
in order gives back the last render.
"""

import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "room-layers")
TMP = os.path.join(ROOT, "scripts", ".room")
DRAFT = "draft" in sys.argv
WIDTH, HEIGHT = (540, 675) if DRAFT else (1080, 1350)
SAMPLES = 48 if DRAFT else 384

NAMES = ["01-empty-room", "02-walls", "03-lighting", "04-rug", "05-sofa", "06-table", "07-storage-and-art", "08-chair-and-plant"]

random.seed(7)
os.makedirs(OUT, exist_ok=True)
os.makedirs(TMP, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Room: back wall at y = 0, the camera looks along +y.
HALF, FRONT, CEIL = 1.72, -6.0, 2.95

stage_of = {}  # object -> first stage (1..8) it appears in
stage_until = {}  # object -> last stage
STAGE = 1
UNTIL = 8


# ---------- materials ----------


def srgb(hex_):
    def channel(c):
        c = int(c, 16) / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (channel(hex_[0:2]), channel(hex_[2:4]), channel(hex_[4:6]), 1)


def material(name, colour, rough=0.6, metal=0.0, **inputs):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = srgb(colour)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    for key, value in inputs.items():
        bsdf.inputs[key.replace("_", " ")].default_value = value
    return mat


def textured(name, dark, light, scale=(1, 1, 1), noise_scale=4.0, rough=0.6, bump=0.0, bump_scale=200.0, detail=8.0, distortion=0.0, **inputs):
    """Noise in object space, stretched by `scale`, coloured between two tones, with an optional fine bump."""
    mat = material(name, light, rough, **inputs)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    coords = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = scale
    links.new(coords.outputs["Object"], mapping.inputs["Vector"])
    grain = nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = noise_scale
    grain.inputs["Detail"].default_value = detail
    grain.inputs["Distortion"].default_value = distortion
    links.new(mapping.outputs["Vector"], grain.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.34
    ramp.color_ramp.elements[0].color = srgb(dark)
    ramp.color_ramp.elements[1].position = 0.68
    ramp.color_ramp.elements[1].color = srgb(light)
    links.new(grain.outputs["Fac"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    if bump:
        fine = nodes.new("ShaderNodeTexNoise")
        fine.inputs["Scale"].default_value = bump_scale
        fine.inputs["Detail"].default_value = 3
        links.new(coords.outputs["Object"], fine.inputs["Vector"])
        node = nodes.new("ShaderNodeBump")
        node.inputs["Strength"].default_value = bump
        node.inputs["Distance"].default_value = 0.01
        links.new(fine.outputs["Fac"], node.inputs["Height"])
        links.new(node.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def glow(name, colour, strength):
    return material(name, "000000", 1, Emission_Color=srgb(colour), Emission_Strength=strength)


# Walnut with grain along x, y or z.
def wood(name, axis, dark="432A19", light="7C5436", rough=0.38):
    scale = [14, 14, 14]
    scale["xyz".index(axis)] = 1.1
    return textured(name, dark, light, tuple(scale), 2.2, rough, bump=0.08, bump_scale=60, distortion=1.6, Coat_Weight=0.25, Coat_Roughness=0.25)


def fabric(name, dark, light, weave=420.0, bump=0.55):
    return textured(name, dark, light, (1, 1, 1), 90, 0.92, bump=bump, bump_scale=weave, detail=3, Sheen_Weight=0.35, Sheen_Roughness=0.4)


walnut_x, walnut_y, walnut_z = wood("walnut-x", "x"), wood("walnut-y", "y"), wood("walnut-z", "z")
brass = textured("brass", "A8834B", "C4A066", (1, 1, 12), 6, 0.27, bump=0.03, Metallic=1.0)
linen = fabric("sofa-linen", "CDBB9C", "DECFB2")
rust = fabric("rust", "8C3F22", "A5522F")
mustard = fabric("mustard", "A9762F", "C18E40")
olive = fabric("olive", "5C5B39", "737049")
ivory = fabric("ivory", "E4DACA", "F1EADC")
charcoal = material("charcoal", "26231F", 0.55)
terracotta = textured("terracotta", "94512F", "B86F45", (1, 1, 1), 9, 0.82, bump=0.25, bump_scale=90)
ceramic = material("ceramic", "E9DFCB", 0.22, Coat_Weight=0.5)
soil = textured("soil", "1E150E", "3A2B1D", noise_scale=40, rough=1, bump=0.8, bump_scale=60)


# ---------- geometry ----------


def link(obj, mat=None):
    scene.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    stage_of[obj] = STAGE
    stage_until[obj] = UNTIL
    return obj


def mesh(name, verts, faces, mat, smooth=True, bevel=0.0, subsurf=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    if smooth:
        for polygon in data.polygons:
            polygon.use_smooth = True
    obj = link(bpy.data.objects.new(name, data), mat)
    if bevel:
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 4
        mod.limit_method = "ANGLE"
        mod.harden_normals = False
    if subsurf:
        mod = obj.modifiers.new("subsurf", "SUBSURF")
        mod.levels = subsurf
        mod.render_levels = subsurf
    return obj


CUBE_FACES = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def box(centre, size, mat, bevel=0.006, rot=(0, 0, 0)):
    x, y, z = (s / 2 for s in size)
    verts = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    obj = mesh("box", verts, CUBE_FACES, mat, smooth=bool(bevel), bevel=bevel)
    obj.location = centre
    obj.rotation_euler = rot
    return obj


def cushion(centre, size, mat, puff=0.035, soft=0.045, rot=(0, 0, 0), piping=None, crease=0.006, axis=2):
    """A stuffed cushion: a gridded box whose two faces along `axis` swell, with rounded edges and light creasing."""
    n = 18
    half = [s / 2 for s in size]
    others = [i for i in range(3) if i != axis]
    verts, faces, index = [], [], {}

    def vertex(cell):
        if cell not in index:
            u = [2 * c / n - 1 for c in cell]
            # Squeeze grid lines to the edges, so the rounding has geometry to bend.
            u = [math.copysign(abs(a) ** 0.72, a) for a in u]
            p = [u[i] * half[i] for i in range(3)]
            # Round the edges.
            r = min(soft, *half)
            inner = [max(-half[i] + r, min(half[i] - r, p[i])) for i in range(3)]
            d = Vector([p[i] - inner[i] for i in range(3)])
            if d.length > 1e-9:
                p = [inner[i] + d.normalized()[i] * r for i in range(3)]
            a, b = (u[i] for i in others)
            swell = puff * ((1 - a * a) * (1 - b * b)) ** 0.55
            p[axis] += swell * u[axis]
            wrinkle = noise.noise(Vector(p) * 9 + Vector(centre) * 3) * crease
            wrinkle += noise.noise(Vector(p) * 23) * crease * 0.35
            p[axis] += wrinkle * u[axis]
            index[cell] = len(verts)
            verts.append(tuple(p))
        return index[cell]

    for ax in range(3):
        i, j = (ax + 1) % 3, (ax + 2) % 3
        for side in (0, n):
            for a in range(n):
                for b in range(n):
                    quad = []
                    for da, db in ((0, 0), (1, 0), (1, 1), (0, 1)):
                        cell = [0, 0, 0]
                        cell[ax], cell[i], cell[j] = side, a + da, b + db
                        quad.append(vertex(tuple(cell)))
                    faces.append(quad if side == n else quad[::-1])
    obj = mesh("cushion", verts, faces, mat, subsurf=1)
    obj.location = centre
    obj.rotation_euler = rot
    if piping:
        # A cord round each swelling face's seam.
        a, b = others
        r = min(soft, *half)
        for side in (-1, 1):
            points = []
            for sa, sb, start in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
                for step in range(7):
                    angle = math.radians(start + step * 15)
                    p = [0.0, 0.0, 0.0]
                    p[a] = sa * (half[a] - r) + math.cos(angle) * r * 0.82
                    p[b] = sb * (half[b] - r) + math.sin(angle) * r * 0.82
                    p[axis] = side * (half[axis] - r * 0.2)
                    points.append(p)
            cord = tube(points + [points[0]], 0.0055, piping, sides=8)
            cord.location = centre
            cord.rotation_euler = rot
    return obj


def smooth_path(points, steps=8):
    """Catmull-Rom through the points."""
    pts = [Vector(p) for p in points]
    pts = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]
    out = []
    for i in range(1, len(pts) - 2):
        a, b, c, d = pts[i - 1 : i + 3]
        for s in range(steps):
            t = s / steps
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    out.append(pts[-2])
    return out


def tube(points, radius, mat, sides=16, flat=1.0, bevel=0.0):
    """A round (or flattened) bar along a path; `radius` is a number or (start, ..., end) to taper."""
    pts = [Vector(p) for p in points]
    radii = radius if isinstance(radius, (list, tuple)) else [radius, radius]
    verts, faces = [], []
    normal = None
    for i, p in enumerate(pts):
        tangent = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if normal is None:
            normal = tangent.orthogonal().normalized()
        normal = (normal - tangent * normal.dot(tangent)).normalized()
        side = tangent.cross(normal)
        t = i / (len(pts) - 1) * (len(radii) - 1)
        k = min(int(t), len(radii) - 2)
        r = radii[k] + (radii[k + 1] - radii[k]) * (t - k)
        for s in range(sides):
            angle = 2 * math.pi * s / sides
            verts.append(tuple(p + normal * math.cos(angle) * r + side * math.sin(angle) * r * flat))
    for i in range(len(pts) - 1):
        for s in range(sides):
            a, b = i * sides + s, i * sides + (s + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(sides))[::-1])
    faces.append(tuple(range((len(pts) - 1) * sides, len(pts) * sides)))
    obj = mesh("tube", verts, faces, mat)
    return obj


def lathe(profile, mat, centre=(0, 0, 0), sides=64, subsurf=0):
    """Turns a (radius, height) profile round the z axis."""
    verts, faces = [], []
    for r, z in profile:
        for s in range(sides):
            a = 2 * math.pi * s / sides
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(len(profile) - 1):
        for s in range(sides):
            a, b = i * sides + s, i * sides + (s + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    obj = mesh("lathe", verts, faces, mat, subsurf=subsurf)
    obj.location = centre
    return obj


def area(centre, size, energy, colour, rot=(0, 0, 0), size_y=None):
    data = bpy.data.lights.new("area", "AREA")
    data.energy = energy
    data.color = srgb(colour)[:3]
    data.size = size
    if size_y:
        data.shape = "RECTANGLE"
        data.size_y = size_y
    obj = link(bpy.data.objects.new("area", data))
    obj.location = centre
    obj.rotation_euler = rot
    obj.visible_camera = False
    return obj


def point(centre, energy, colour, radius=0.04):
    data = bpy.data.lights.new("point", "POINT")
    data.energy = energy
    data.color = srgb(colour)[:3]
    data.shadow_soft_size = radius
    obj = link(bpy.data.objects.new("point", data))
    obj.location = centre
    return obj


# ---------- 1: the empty room ----------

WINDOW = (-2.05, -0.75, 0.75, 2.35)  # y from, y to, z from, z to, on the left wall


def shell(wall, side_wall, floor_mats, ceiling):
    """Walls, floor and ceiling; the left wall has a window hole."""
    y0, y1, z0, z1 = WINDOW
    box((0, 0.1, CEIL / 2), (HALF * 2 + 0.4, 0.2, CEIL), wall, 0)
    box((HALF + 0.1, FRONT / 2, CEIL / 2), (0.2, -FRONT, CEIL), side_wall, 0)
    x = -HALF - 0.1
    box((x, (FRONT + y0) / 2, CEIL / 2), (0.2, y0 - FRONT, CEIL), side_wall, 0)
    box((x, y1 / 2, CEIL / 2), (0.2, -y1, CEIL), side_wall, 0)
    box((x, (y0 + y1) / 2, z0 / 2), (0.2, y1 - y0, z0), side_wall, 0)
    box((x, (y0 + y1) / 2, (z1 + CEIL) / 2), (0.2, y1 - y0, CEIL - z1), side_wall, 0)
    box((0, FRONT / 2, CEIL + 0.05), (HALF * 2 + 0.4, -FRONT, 0.1), ceiling, 0)
    floor_mats()


def window_fittings():
    y0, y1, z0, z1 = WINDOW
    mid, x = (y0 + y1) / 2, -HALF - 0.12
    frame = walnut_z
    for y in (y0 + 0.03, mid, y1 - 0.03):
        box((x, y, (z0 + z1) / 2), (0.06, 0.06, z1 - z0), frame)
    for z in (z0 + 0.03, z0 + 1.15, z1 - 0.03):
        box((x, mid, z), (0.06, y1 - y0, 0.055), walnut_y)
    box((-HALF + 0.015, mid, z0 - 0.02), (0.14, y1 - y0 + 0.12, 0.045), walnut_y, 0.01)


# Bare plaster and a raw screed floor.
raw_wall = textured("raw-wall", "BFB9AF", "CDC7BC", noise_scale=2.2, rough=0.95, bump=0.5, bump_scale=55)
screed = textured("screed", "938C83", "A8A198", noise_scale=1.6, rough=0.85, bump=0.4, bump_scale=35)

STAGE, UNTIL = 1, 1
shell(raw_wall, raw_wall, lambda: box((0, FRONT / 2, -0.05), (HALF * 2 + 0.4, -FRONT, 0.1), screed, 0), raw_wall)

# ---------- 2: walls and floor finish ----------

STAGE, UNTIL = 2, 8
plaster = textured("plaster", "E9DFCD", "F1E9DA", noise_scale=1.4, rough=0.9, bump=0.18, bump_scale=120)
accent = textured("limewash", "B98E6C", "C79F7E", noise_scale=2.6, rough=0.95, bump=0.3, bump_scale=80, distortion=0.8)
ceiling_paint = material("ceiling", "F4EFE5", 0.9)
planks = [wood(f"plank-{i}", "y", dark, light, 0.32) for i, (dark, light) in enumerate([("6E4A2F", "A0754F"), ("77502F", "AC8058"), ("664329", "956B47")])]


def plank_floor():
    box((0, FRONT / 2, -0.06), (HALF * 2 + 0.4, -FRONT, 0.1), charcoal, 0)
    width, x = 0.17, -HALF
    while x < HALF:
        y = FRONT - random.random()
        while y < 0:
            length = random.uniform(0.7, 1.5)
            end = min(y + length, 0)
            box((x + width / 2, (y + end) / 2, -0.01), (width - 0.0025, end - y - 0.0025, 0.02), random.choice(planks), 0.0015)
            y += length
        x += width


shell(plaster, plaster, plank_floor, ceiling_paint)

# Arched limewash niche behind the sofa, with a walnut edge.
ARCH_X, ARCH_R, ARCH_H = -0.3, 0.98, 1.56
outline = [(ARCH_X - ARCH_R, 0.0)] + [(ARCH_X - ARCH_R * math.cos(a), ARCH_H + ARCH_R * math.sin(a)) for a in (math.pi * i / 48 for i in range(49))] + [(ARCH_X + ARCH_R, 0.0)]
mesh("arch", [(x, -0.006, z) for x, z in outline], [tuple(range(len(outline)))], accent, smooth=False)
tube([(x, -0.012, z) for x, z in outline], 0.016, walnut_z, sides=12)

# Skirting, cornice and window.
for z, h in ((0.05, 0.1), (CEIL - 0.04, 0.08)):
    mat = walnut_x if z < 1 else ceiling_paint
    mat_y = walnut_y if z < 1 else ceiling_paint
    if z < 1:
        for a, b in ((-HALF, ARCH_X - ARCH_R - 0.01), (ARCH_X + ARCH_R + 0.01, HALF)):
            box(((a + b) / 2, -0.012, z), (b - a, 0.024, h), mat)
    else:
        box((0, -0.03, z), (HALF * 2, 0.06, h), mat, 0.02)
    for side in (-HALF + 0.012, HALF - 0.012):
        box((side, FRONT / 2, z), (0.024, -FRONT, h), mat_y)
window_fittings()

# The window is also in the bare room.
STAGE, UNTIL = 1, 1
window_fittings()

# Curtains: rod and two sheer linen falls.
STAGE, UNTIL = 2, 8


def curtain(y_from, y_to, x, mat, folds, depth=0.045):
    cols, rows = folds * 14, 30
    verts, faces = [], []
    for r in range(rows + 1):
        t = r / rows
        z = 0.015 + (2.52 - 0.015) * t
        for c in range(cols + 1):
            s = c / cols
            wave = math.sin(s * folds * 2 * math.pi) * depth * (1.15 - 0.45 * t) + noise.noise(Vector((s * 7, t * 3, y_from))) * 0.02
            verts.append((x + wave, y_from + (y_to - y_from) * s, z))
    for r in range(rows):
        for c in range(cols):
            a = r * (cols + 1) + c
            faces.append((a, a + 1, a + cols + 2, a + cols + 1))
    return mesh("curtain", verts, faces, mat)


drape = fabric("drape", "C9B490", "D9C7A6", 300, 0.4)
curtain(WINDOW[0] - 0.36, WINDOW[0] + 0.06, -HALF + 0.11, drape, 5)
curtain(WINDOW[1] - 0.04, WINDOW[1] + 0.4, -HALF + 0.11, drape, 5)
tube([(-HALF + 0.11, WINDOW[0] - 0.45, 2.55), (-HALF + 0.11, WINDOW[1] + 0.5, 2.55)], 0.014, brass)

# Daylight through the window: a soft sky panel and a low sun.
STAGE, UNTIL = 1, 8
box((-HALF - 0.75, -1.4, 1.6), (0.02, 3.2, 3.2), glow("sky", "DCE8F2", 2.2), 0)
area((-HALF - 0.32, -1.4, 1.55), 1.3, 32, "EAF1FA", (0, math.radians(-90), 0), 1.6)
# Photographer's fill from behind the camera.
area((0.6, -5.4, 2.3), 2.2, 30, "FFF4E6", (math.radians(78), 0, math.radians(6)))
sun = bpy.data.lights.new("sun", "SUN")
sun.energy, sun.angle, sun.color = 2.6, math.radians(2.5), srgb("FFE3BC")[:3]
sun_obj = link(bpy.data.objects.new("sun", sun))
sun_obj.rotation_euler = Vector((0.78, 0.38, -0.5)).to_track_quat("-Z", "Y").to_euler()

# The bare room has nothing to bounce light around, so it gets a little more.
STAGE, UNTIL = 1, 1
area((-0.9, -2.6, 2.8), 1.6, 26, "F1F4F8", (math.radians(35), math.radians(-20), 0))

# ---------- 3: lighting on ----------

STAGE, UNTIL = 3, 8
# Ceiling cove washing the back wall.
box((0, -0.19, CEIL - 0.13), (HALF * 2, 0.05, 0.09), ceiling_paint, 0.012)
area((0, -0.09, CEIL - 0.1), 3.2, 9, "FFC27A", (math.radians(12), 0, 0), 0.06)
# Cane pendant over the seating, off to the right of the arch.
PX, PY, PZ = 1.12, -0.55, 2.12
tube([(PX, PY, CEIL), (PX, PY, PZ + 0.2)], 0.004, charcoal, sides=8)
lathe([(0.012, 0.215), (0.03, 0.2), (0.032, 0.17)], brass, (PX, PY, PZ))
rattan = material("rattan", "B48A52", 0.55)


def shade_radius(t):  # t: 0 at the mouth, 1 at the crown
    return 0.22 * math.sqrt(max(1 - t * t, 0)) + 0.028 * t


for i in range(44):
    a = 2 * math.pi * i / 44
    tube([(PX + shade_radius(t) * math.cos(a), PY + shade_radius(t) * math.sin(a), PZ + t * 0.19) for t in (j / 14 for j in range(15))], 0.0035, rattan, sides=6)
for t in (0.0, 0.32, 0.62, 0.86):
    r = shade_radius(t)
    tube([(PX + r * math.cos(a), PY + r * math.sin(a), PZ + t * 0.19) for a in (2 * math.pi * j / 48 for j in range(49))], 0.006, rattan, sides=6)
lathe([(0.001, 0.0), (0.035, 0.015), (0.045, 0.05), (0.03, 0.09), (0.014, 0.11)], glow("bulb", "FFD59A", 14), (PX, PY, PZ + 0.02))
point((PX, PY, PZ + 0.03), 26, "FFB565", 0.05)

# ---------- 4: rug ----------

STAGE = 4
RX, RY, RW, RD = -0.12, -1.22, 2.55, 1.75


def rug_material():
    """A dhurrie: ivory field with a rust border, thin charcoal rules and a row of diamonds."""
    mat = fabric("rug", "B9B2A6", "FFFFFF", 160, 1.0)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    weave = bsdf.inputs["Base Color"].links[0].from_socket
    size = (512, int(512 * RD / RW))
    image = bpy.data.images.new("rug-pattern", *size, alpha=True)
    w, h = size
    x, y = np.meshgrid((np.arange(w) + 0.5) / w * RW - RW / 2, (np.arange(h) + 0.5) / h * RD - RD / 2)
    edge = np.minimum(RW / 2 - np.abs(x), RD / 2 - np.abs(y))

    def rgb(hex_):
        return np.array([int(hex_[i : i + 2], 16) / 255 for i in (0, 2, 4)] + [1])

    out = np.tile(rgb("E6D9C1"), (h, w, 1))
    out[edge < 0.2] = rgb("96482A")
    for at in (0.035, 0.2, 0.255):
        out[np.abs(edge - at) < 0.009] = rgb("3A2C22")
    along = np.where(RW / 2 - np.abs(x) < RD / 2 - np.abs(y), y, x)
    diamonds = (np.abs((along / 0.15) % 1 - 0.5) * 2 * 0.062 + np.abs(edge - 0.117)) < 0.045
    out[diamonds] = rgb("D9B46C")
    for cx in (-0.66, 0.0, 0.66):
        d = np.abs(x - cx) / 0.27 + np.abs(y) / 0.36
        out[(d < 1) & (d > 0.86)] = rgb("96482A")
        out[(d < 0.62) & (d > 0.54)] = rgb("5C5B39")
        out[d < 0.2] = rgb("B08D57")
    jitter = np.random.default_rng(3).normal(0, 0.035, (h, w))[..., None]
    out[..., :3] = np.clip(out[..., :3] + jitter, 0, 1)
    image.pixels.foreach_set(out.astype(np.float32).ravel())
    image.pack()
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    mix = nodes.new("ShaderNodeVectorMath")
    mix.operation = "MULTIPLY"
    links.new(tex.outputs["Color"], mix.inputs[0])
    links.new(weave, mix.inputs[1])
    links.new(mix.outputs[0], bsdf.inputs["Base Color"])
    return mat


rug = box((RX, RY, 0.009), (RW, RD, 0.014), rug_material(), 0.005)
uv = rug.data.uv_layers.new()
for loop in rug.data.loops:
    co = rug.data.vertices[loop.vertex_index].co
    uv.data[loop.index].uv = (co.x / RW + 0.5, co.y / RD + 0.5)
tassel = fabric("tassel", "D8CBB0", "EBE0C9", 200, 0.3)
for end in (-1, 1):
    y = RY - RD / 2 + 0.02
    while y < RY + RD / 2 - 0.01:
        x = RX + end * RW / 2
        sway = random.uniform(-0.012, 0.012)
        tube([(x, y, 0.012), (x + end * 0.035, y + sway * 0.5, 0.008), (x + end * random.uniform(0.07, 0.085), y + sway, 0.004)], (0.0045, 0.0028), tassel, sides=6)
        y += 0.017

# ---------- 5: sofa ----------

STAGE = 5
SX, SY, SW = -0.3, -0.56, 1.92
cord = fabric("cord", "7A351D", "8C3F22")
# Walnut base on turned, splayed legs.
box((SX, SY, 0.215), (SW, 0.86, 0.085), walnut_x, 0.022)
for dx in (-1, 1):
    for dy in (-1, 1):
        x, y = SX + dx * (SW / 2 - 0.11), SY + dy * 0.33
        tube([(x, y, 0.19), (x + dx * 0.012, y + dy * 0.008, 0.11), (x + dx * 0.038, y + dy * 0.026, 0.014)], (0.036, 0.028, 0.015), walnut_z, sides=20)
        tube([(x + dx * 0.038, y + dy * 0.026, 0.03), (x + dx * 0.043, y + dy * 0.03, 0.002)], (0.0165, 0.016), brass, sides=20)
# Upholstered deck, arms and back frame.
cushion((SX, SY - 0.01, 0.31), (SW - 0.04, 0.82, 0.11), linen, 0.004, 0.035, crease=0.002)
for dx in (-1, 1):
    cushion((SX + dx * (SW / 2 - 0.1), SY - 0.01, 0.485), (0.19, 0.84, 0.25), linen, 0.012, 0.085, axis=0, crease=0.004)
    cushion((SX + dx * (SW / 2 - 0.1), SY - 0.01, 0.625), (0.215, 0.86, 0.085), linen, 0.018, 0.04, piping=cord)
cushion((SX, SY + 0.34, 0.57), (SW - 0.36, 0.17, 0.42), linen, 0.01, 0.07, axis=1)
seat = (SW - 0.39) / 2
for dx in (-1, 1):
    x = SX + dx * (seat / 2 + 0.003)
    cushion((x, SY - 0.085, 0.435), (seat, 0.67, 0.15), linen, 0.028, 0.055, piping=cord)
    cushion((x, SY + 0.19, 0.68), (seat, 0.19, 0.38), linen, 0.055, 0.085, rot=(math.radians(-11), 0, 0), piping=cord, axis=1, crease=0.009)


def pillow(x, y, z, size, mat, lean, turn, roll):
    cushion((x, y, z), (size, 0.075, size), mat, 0.062, 0.036, rot=(math.radians(lean), math.radians(roll), math.radians(turn)), piping=brass if mat is rust else None, axis=1, crease=0.011)


pillow(SX - 0.56, SY + 0.04, 0.685, 0.4, rust, -17, 16, 7)
pillow(SX - 0.34, SY - 0.07, 0.63, 0.31, ivory, -20, 4, -9)
pillow(SX + 0.58, SY + 0.03, 0.685, 0.39, mustard, -17, -14, -6)
# A throw over the right arm.


def throw():
    ax = SX + SW / 2 - 0.1
    path = [(-0.2, 0.555), (-0.135, 0.645), (-0.08, 0.69), (0.0, 0.698), (0.08, 0.69), (0.125, 0.65), (0.135, 0.56), (0.14, 0.42), (0.142, 0.3)]
    pts = smooth_path([(x, 0, z) for x, z in path], 8)
    cols = 40
    verts, faces = [], []
    for i, p in enumerate(pts):
        for c in range(cols + 1):
            s = c / cols
            hang = i / len(pts)
            fold = math.sin(s * 17 + hang * 3) * 0.009 * hang + noise.noise(Vector((s * 5, hang * 6, 1))) * 0.006
            verts.append((ax + p.x + max(0, fold) * (1 if p.x > 0 else 0), SY - 0.34 + s * 0.42 + math.sin(hang * 5) * 0.012, p.z + (fold if abs(p.x) < 0.1 else 0)))
    for i in range(len(pts) - 1):
        for c in range(cols):
            a = i * (cols + 1) + c
            faces.append((a, a + 1, a + cols + 2, a + cols + 1))
    cloth = mesh("throw", verts, faces, olive)
    solid = cloth.modifiers.new("solid", "SOLIDIFY")
    solid.thickness = 0.011
    solid.offset = 0
    for c in range(cols + 1):
        v = verts[(len(pts) - 1) * (cols + 1) + c]
        if c % 2 == 0:
            tube([v, (v[0] + 0.004, v[1] + random.uniform(-0.006, 0.006), v[2] - 0.055)], (0.0035, 0.002), olive, sides=5)


throw()

# ---------- 6: coffee table ----------

STAGE = 6
TX, TY, TZ = -0.28, -1.48, 0.37


def oval(cx, cy, z, a, b, thick, mat, edge=0.012):
    profile = [(0.001, -thick / 2), (1 - edge / a, -thick / 2), (1, -thick / 4), (1, thick / 4), (1 - edge / a, thick / 2), (0.001, thick / 2)]
    obj = lathe(profile, mat, (cx, cy, z), 96)
    obj.data.transform(Matrix.Diagonal((a, b, 1, 1)))
    mod = obj.modifiers.new("bevel", "BEVEL")
    mod.width, mod.segments, mod.limit_method = 0.004, 3, "ANGLE"
    return obj


oval(TX, TY, TZ, 0.54, 0.31, 0.042, walnut_x)
oval(TX, TY, 0.14, 0.37, 0.2, 0.022, walnut_x)
for dx in (-1, 1):
    for dy in (-1, 1):
        tube(smooth_path([(TX + dx * 0.33, TY + dy * 0.17, TZ - 0.01), (TX + dx * 0.34, TY + dy * 0.175, 0.2), (TX + dx * 0.4, TY + dy * 0.21, 0.012)], 8), (0.033, 0.024, 0.014), walnut_z, sides=20)
top = TZ + 0.021
# A brass urli with water and marigolds, two books and two cups on a tray.
lathe([(0.001, 0.008), (0.07, 0.008), (0.115, 0.028), (0.138, 0.062), (0.15, 0.066), (0.147, 0.074), (0.13, 0.066), (0.105, 0.036), (0.06, 0.02), (0.001, 0.019)], brass, (TX - 0.1, TY - 0.02, top - 0.006))
lathe([(0.001, 0.052), (0.119, 0.052)], material("water", "4A4130", 0.03, Coat_Weight=1.0), (TX - 0.1, TY - 0.02, top))
marigolds = [material("marigold", "E28A12", 0.75), material("marigold-light", "F0B41E", 0.75)]
for i in range(9):
    cx, cy = TX - 0.1 + random.uniform(-0.075, 0.075), TY - 0.02 + random.uniform(-0.07, 0.07)
    mat = marigolds[i % 2]
    for ring, (count, r, z) in enumerate(((11, 0.019, 0.06), (8, 0.012, 0.067), (4, 0.005, 0.071))):
        for p in range(count):
            a = 2 * math.pi * p / count + ring
            tube([(cx, cy, top + z - 0.008), (cx + r * math.cos(a), cy + r * math.sin(a), top + z)], (0.004, 0.0075, 0.002), mat, sides=6, flat=0.5)
for i, (mat, w, d) in enumerate(((material("book-1", "2F4A45", 0.6), 0.25, 0.18), (material("book-2", "B9653C", 0.6), 0.22, 0.16))):
    z = top + 0.014 + i * 0.029
    rot = (0, 0, math.radians(-12 + i * 17))
    box((TX + 0.24, TY, z), (w, d, 0.028), mat, 0.004, rot)
    box((TX + 0.245, TY - 0.004, z), (w - 0.004, d - 0.002, 0.018), ivory, 0.001, rot)
lathe([(0.001, 0.0), (0.028, 0.0), (0.036, 0.04), (0.037, 0.06), (0.033, 0.06), (0.03, 0.02), (0.001, 0.012)], ceramic, (TX + 0.24, TY, top + 0.057))

# ---------- 7: storage and art ----------

STAGE = 7
# Fluted walnut sideboard.
CX, CY, CW, CD = 1.21, -0.245, 0.9, 0.42
box((CX, CY, 0.43), (CW, CD, 0.5), walnut_x, 0.012)
box((CX, CY - 0.005, 0.695), (CW + 0.04, CD + 0.035, 0.032), walnut_x, 0.01)
count = 36
for i in range(count):
    x = CX - CW / 2 + 0.02 + (CW - 0.04) * i / (count - 1)
    if i not in (count // 2 - 1, count // 2):
        tube([(x, CY - CD / 2 - 0.001, 0.215), (x, CY - CD / 2 - 0.001, 0.645)], 0.0105, walnut_z, sides=12)
for dx in (-0.033, 0.033):
    tube([(CX + dx, CY - CD / 2 - 0.022, 0.37), (CX + dx, CY - CD / 2 - 0.022, 0.51)], 0.0075, brass)
    for z in (0.39, 0.49):
        tube([(CX + dx, CY - CD / 2 - 0.022, z), (CX + dx, CY - CD / 2 + 0.01, z)], 0.005, brass, sides=8)
for dx in (-1, 1):
    for dy in (-1, 1):
        x, y = CX + dx * (CW / 2 - 0.06), CY + dy * (CD / 2 - 0.06)
        tube([(x, y, 0.19), (x + dx * 0.02, y + dy * 0.012, 0.004)], (0.026, 0.013), brass, sides=20)
ctop = 0.711
# Terracotta vase with dry grass, brass lamp-shaped pot and a diya.
lathe([(0.001, 0), (0.05, 0), (0.092, 0.06), (0.098, 0.12), (0.07, 0.19), (0.033, 0.23), (0.03, 0.265), (0.043, 0.29), (0.036, 0.29), (0.024, 0.26)], terracotta, (CX + 0.2, CY + 0.02, ctop))
straw = material("straw", "C9A66B", 0.8)
for i in range(26):
    a, lean = random.uniform(0, 6.28), random.uniform(0.03, 0.17)
    h = random.uniform(0.36, 0.62)
    base = Vector((CX + 0.2, CY + 0.02, ctop + 0.26))
    tip = base + Vector((lean * math.cos(a), lean * math.sin(a) * 0.6, h - 0.1))
    mid = base + Vector((lean * 0.3 * math.cos(a), lean * 0.2 * math.sin(a), h * 0.45))
    tube(smooth_path([base, mid, tip], 8), (0.0022, 0.0016), straw, sides=5)
    tube([tip, tip + (tip - mid).normalized() * 0.045, tip + (tip - mid).normalized() * 0.085], (0.002, 0.008, 0.001), straw, sides=6)
lathe([(0.001, 0), (0.06, 0), (0.063, 0.008), (0.022, 0.025), (0.016, 0.055), (0.055, 0.09), (0.066, 0.13), (0.045, 0.17), (0.024, 0.19), (0.036, 0.215), (0.03, 0.216), (0.018, 0.19)], brass, (CX - 0.13, CY + 0.02, ctop))
for i, (mat, w) in enumerate(((material("book-3", "6B4A32", 0.6), 0.2), (material("book-4", "D8CBB0", 0.7), 0.17))):
    box((CX - 0.31, CY, ctop + 0.015 + i * 0.03), (w, 0.14, 0.03), mat, 0.004, (0, 0, math.radians(5 - i * 9)))


def disc(cx, cz, y, r, mat, half=False, sides=48):
    angles = [math.pi * i / sides for i in range(sides + 1)] if half else [2 * math.pi * i / sides for i in range(sides)]
    verts = [(cx + r * math.cos(a), y, cz + r * math.sin(a)) for a in angles]
    return mesh("disc", verts, [tuple(range(len(verts)))], mat, smooth=False)


def frame(cx, cz, w, h, y):
    for dx in (-1, 1):
        box((cx + dx * w / 2, y - 0.018, cz), (0.024, 0.036, h + 0.024), walnut_z, 0.005)
    for dz in (-1, 1):
        box((cx, y - 0.018, cz + dz * h / 2), (w + 0.024, 0.036, 0.024), walnut_x, 0.005)
    box((cx, y - 0.006, cz), (w, 0.01, h), textured("mount", "EFE7D6", "F3ECDF", noise_scale=30, rough=0.95), 0)


paint = {name: textured(name, a, b, noise_scale=14, rough=0.9, bump=0.2) for name, a, b in (("p-rust", "8E4224", "A8532F"), ("p-ochre", "B5822F", "CB9B49"), ("p-ink", "2D2925", "3B3630"), ("p-sage", "6D7457", "828A6A"))}
# A pair of arch-and-sun prints above the sofa.
for i, x in enumerate((ARCH_X - 0.31, ARCH_X + 0.31)):
    z = 1.66
    frame(x, z, 0.48, 0.66, -0.012)
    y = -0.0245
    body, sunk = (paint["p-rust"], paint["p-ochre"]) if i == 0 else (paint["p-sage"], paint["p-rust"])
    disc(x, z - 0.04, y, 0.15, body, half=True)
    box((x, y + 0.001, z - 0.13), (0.3, 0.002, 0.18), body, 0)
    disc(x, z - 0.03, y - 0.001, 0.075, ivory if i == 0 else paint["p-ochre"], half=True)
    box((x, y - 0.001, z - 0.12), (0.15, 0.002, 0.18), ivory if i == 0 else paint["p-ochre"], 0)
    disc(x + (0.06 if i == 0 else -0.06), z + 0.19, y, 0.05, sunk)
    box((x, y, z - 0.245), (0.36, 0.002, 0.012), paint["p-ink"], 0)
# Round brass sun mirror above the sideboard.
MX, MZ = 1.2, 1.42
ring = [(MX + 0.25 * math.cos(a), -0.035, MZ + 0.25 * math.sin(a)) for a in (2 * math.pi * i / 72 for i in range(73))]
tube(ring, 0.019, brass)
disc(MX, MZ, -0.03, 0.245, material("mirror", "D9D4CA", 0.04, 1.0), sides=72)
for i in range(40):
    a = 2 * math.pi * i / 40
    reach = 0.335 if i % 2 == 0 else 0.3
    tube([(MX + 0.262 * math.cos(a), -0.022, MZ + 0.262 * math.sin(a)), (MX + reach * math.cos(a), -0.018, MZ + reach * math.sin(a))], (0.0065, 0.0035), brass, sides=8)

# ---------- 8: chair and plant ----------

STAGE = 8
# Cane-backed walnut armchair, front right, turned towards the table.
chair_parts_before = set(stage_of)
cane = material("cane", "BE9660", 0.5)


def leg(points, r):
    return tube(smooth_path(points, 8), r, walnut_z, sides=18)


for dx in (-1, 1):
    x = dx * 0.29
    leg([(x * 1.09, -0.31, 0.003), (x, -0.27, 0.22), (x, -0.255, 0.42), (x * 1.02, -0.25, 0.57)], (0.016, 0.028, 0.022))
    leg([(x * 1.07, 0.34, 0.003), (x, 0.26, 0.24), (x * 0.97, 0.25, 0.42), (x * 0.94, 0.31, 0.68), (x * 0.88, 0.37, 0.86)], (0.016, 0.03, 0.02))
    # Sculpted armrest, flatter than it is wide.
    arm = tube(smooth_path([(x * 1.02, -0.31, 0.578), (x * 1.08, -0.16, 0.592), (x * 1.05, 0.06, 0.595), (x * 0.97, 0.3, 0.61)], 10), (0.028, 0.036, 0.02), walnut_y, sides=20, flat=1.0)
    box((x, 0.0, 0.3), (0.035, 0.52, 0.065), walnut_y, 0.012)
for y, z in ((-0.255, 0.3), (0.25, 0.3)):
    box((0, y, z), (0.56, 0.035, 0.065), walnut_x, 0.012)
tube(smooth_path([(-0.255, 0.368, 0.855), (0, 0.405, 0.888), (0.255, 0.368, 0.855)], 12), 0.027, walnut_x, sides=20)
tube(smooth_path([(-0.272, 0.27, 0.5), (0, 0.295, 0.5), (0.272, 0.27, 0.5)], 12), 0.019, walnut_x, sides=16)


def cane_back():
    def at(u, v):  # u across -1..1, v up 0..1
        y = 0.27 + v * 0.1 + (1 - u * u) * (0.025 + 0.012 * v)
        return (u * (0.268 - 0.018 * v), y, 0.5 + v * (0.355 + (1 - u * u) * 0.03))

    for i in range(-14, 29):
        for slope in (1, -1):
            line = []
            for j in range(21):
                v = j / 20
                u = -1 + 2 * (i / 14) + slope * (v - 0.5) * 1.3
                if -1 <= u <= 1:
                    line.append(at(u, v))
            if len(line) > 1:
                tube(line, 0.0022, cane, sides=5)
    for u in (-1, -0.5, 0, 0.5, 1):
        tube([at(u, j / 8) for j in range(9)], 0.0032, cane, sides=6)


cane_back()
cushion((0, -0.005, 0.385), (0.55, 0.54, 0.12), olive, 0.03, 0.05, piping=cord)
cushion((0, 0.19, 0.6), (0.36, 0.09, 0.22), ivory, 0.045, 0.04, rot=(math.radians(-13), 0, 0), axis=1, crease=0.008)

turn = Matrix.Translation((1.0, -1.43, 0)) @ Matrix.Rotation(math.radians(-38), 4, "Z") @ Matrix.Diagonal((0.93, 0.93, 0.93, 1))
bpy.context.view_layer.update()
for obj in set(stage_of) - chair_parts_before:
    obj.matrix_world = turn @ obj.matrix_world

# Areca palm in a terracotta pot, back left.
FX, FY = -1.43, -0.42
lathe([(0.001, 0), (0.12, 0), (0.13, 0.01), (0.185, 0.3), (0.2, 0.31), (0.2, 0.355), (0.175, 0.355), (0.165, 0.31), (0.001, 0.3)], terracotta, (FX, FY, 0.0))
for z in (0.09, 0.115):
    r = 0.13 + (z - 0.01) / 0.29 * 0.055 + 0.002
    tube([(FX + r * math.cos(a), FY + r * math.sin(a), z) for a in (2 * math.pi * j / 64 for j in range(65))], 0.006, terracotta, sides=8)
lathe([(0.001, 0.335), (0.17, 0.325)], soil, (FX, FY, 0.0))
greens = [textured(f"leaf-{i}", a, b, noise_scale=12, rough=0.42, Coat_Weight=0.15) for i, (a, b) in enumerate((("2F4A22", "486B30"), ("3D5A27", "5C7D38"), ("26401E", "3A5A2A")))]
stem = material("stem", "6B7A3A", 0.6)


def leaflet(base, direction, up, length, width, mat):
    d = direction.normalized()
    side = d.cross(up).normalized()
    verts, faces = [], []
    steps = 9
    for i in range(steps + 1):
        t = i / steps
        w = width * math.sin(math.pi * min(t * 0.92 + 0.04, 1)) ** 0.8 * (1 - t * 0.35)
        mid = base + d * length * t + Vector((0, 0, -length * 0.42 * t * t))
        for k in (-1, 0, 1):
            verts.append(tuple(mid + side * w * k + Vector((0, 0, abs(k) * w * 0.55))))
    for i in range(steps):
        a = i * 3
        faces += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
    mesh("leaflet", verts, faces, mat)


for i in range(13):
    a = i * 2.39996
    reach = random.uniform(0.14, 0.34)
    height = random.uniform(0.75, 1.5)
    base = Vector((FX + 0.05 * math.cos(a), FY + 0.05 * math.sin(a), 0.32))
    # Keep the fronds off the walls.
    end = Vector((max(FX + reach * math.cos(a) * 1.25, -HALF + 0.14), min(FY + reach * math.sin(a), -0.14), height))
    mid = base.lerp(end, 0.45) + Vector((0, 0, height * 0.22))
    path = smooth_path([base, mid, end], 20)
    tube(path, (0.009, 0.006, 0.002), stem, sides=8)
    mat = greens[i % 3]
    for j in range(15, len(path) - 1, 2):
        tangent = (path[j + 1] - path[j - 1]).normalized()
        out = tangent.cross(Vector((0, 0, 1))).normalized()
        t = j / len(path)
        for s in (-1, 1):
            direction = out * s * 0.8 + tangent * 0.75 + Vector((0, 0, random.uniform(-0.05, 0.3)))
            length = 0.24 * (1.15 - t * 0.55)
            tip = path[j] + direction.normalized() * length
            if tip.x > -HALF + 0.03 and tip.y < -0.03:
                leaflet(path[j], direction, Vector((0, 0, 1)), length, 0.019, mat)

# ---------- camera and render ----------

cam_data = bpy.data.cameras.new("camera")
cam_data.lens = 37
cam_data.sensor_fit = "VERTICAL"
cam_data.sensor_height = 36
cam_data.shift_y = -0.075
cam = bpy.data.objects.new("camera", cam_data)
scene.collection.objects.link(cam)
cam.location = (0.0, -5.05, 1.5)
cam.rotation_euler = (math.radians(90), 0, 0)
scene.camera = cam

world = bpy.data.worlds.new("world")
scene.world = world
world.use_nodes = True
background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
background.inputs["Color"].default_value = srgb("EDE3D2")
background.inputs["Strength"].default_value = 0.45

scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for backend in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
    try:
        prefs.compute_device_type = backend
    except TypeError:
        continue
    prefs.get_devices()
    gpus = [d for d in prefs.devices if d.type != "CPU"]
    if gpus:
        for d in prefs.devices:
            d.use = d.type != "CPU"
        scene.cycles.device = "GPU"
        print("GPU:", backend, [d.name for d in gpus])
        break

scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.008
scene.cycles.use_denoising = True
scene.cycles.seed = 11
scene.cycles.max_bounces = 8
scene.render.resolution_x, scene.render.resolution_y = WIDTH, HEIGHT
scene.render.dither_intensity = 0.0
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = 0.22
settings = scene.render.image_settings
settings.file_format = "PNG"
settings.color_mode = "RGBA"


def render(path, stage):
    for obj, first in stage_of.items():
        obj.hide_render = not (first <= stage <= stage_until[obj])
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def pixels(path):
    image = bpy.data.images.load(path, check_existing=False)
    data = np.empty(WIDTH * HEIGHT * 4, np.float32)
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    return data.reshape(HEIGHT, WIDTH, 4)


def mask(stage):
    """Where the objects added at this stage are seen, occlusion included."""
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "FLAT"
    scene.display.shading.color_type = "OBJECT"
    scene.display.render_aa = "16"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    scene.render.film_transparent = True
    for obj, first in stage_of.items():
        obj.color = (1, 1, 1, 1) if first == stage else (0, 0, 0, 1)
    path = os.path.join(TMP, f"mask-{stage}.png")
    render(path, stage)
    data = pixels(path)
    return data[..., 0] * data[..., 3]


def blur(a, radius):
    for axis in (0, 1):
        pad = [(radius + 1, radius) if i == axis else (0, 0) for i in range(a.ndim)]
        total = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis, dtype=np.float64)
        n = a.shape[axis]
        a = ((total.take(range(2 * radius + 1, 2 * radius + 1 + n), axis) - total.take(range(0, n), axis)) / (2 * radius + 1)).astype(np.float32)
    return a


def layer(before, after, seen):
    """What this stage adds: the object itself, and the shadow it casts close by.

    Faint bounce light across the rest of the room is left out: it would travel with a sliding layer.
    """
    luma = np.array([0.2126, 0.7152, 0.0722], np.float32)
    darker = 1 - blur(after @ luma, 4) / np.maximum(blur(before @ luma, 4), 1e-3)
    near = np.clip(blur(blur(seen, 45), 45) * 5, 0, 1)
    shadow = np.clip((darker - 0.02) * 1.15, 0, 0.85) * near
    shadow = np.round(shadow * 64) / 64
    under = (1 - seen) * shadow
    alpha = seen + under
    dark = np.array([0.11, 0.06, 0.03], np.float32)
    colour = (seen[..., None] * after + under[..., None] * dark) / np.maximum(alpha, 1e-4)[..., None]
    colour[alpha == 0] = 0
    return np.dstack([np.clip(colour, 0, 1), alpha]).astype(np.float32)


def save(rgba, name, quality):
    image = bpy.data.images.new(name, WIDTH, HEIGHT, alpha=True)
    image.alpha_mode = "STRAIGHT"
    image.pixels.foreach_set(rgba.astype(np.float32).ravel())
    image.file_format = "WEBP"
    path = os.path.join(OUT, f"{name}.webp")
    image.save(filepath=path, quality=quality)
    bpy.data.images.remove(image)
    return os.path.getsize(path)


def over(base, top):
    a = top[..., 3:]
    return top[..., :3] * a + base * (1 - a)


if DRAFT:
    render(os.path.join(TMP, "draft.png"), 8)
    sys.exit(0)

# "-- export" reuses the stage renders from the last full run.
if "export" not in sys.argv:
    for stage in range(1, 9):
        render(os.path.join(TMP, f"stage-{stage}.png"), stage)
stages = [pixels(os.path.join(TMP, f"stage-{s}.png"))[..., :3] for s in range(1, 9)]

total, built = 0, None
for i, name in enumerate(NAMES):
    if i < 3:
        rgba = np.dstack([stages[i], np.ones((HEIGHT, WIDTH), np.float32)])
    else:
        rgba = layer(built, stages[i][..., :3], mask(i + 1))
    size = save(rgba, name, 90 if i < 3 else 84)
    total += size
    # Build on what the browser will really show, compression included.
    shown = pixels(os.path.join(OUT, f"{name}.webp"))
    built = over(built, shown) if i >= 3 else shown[..., :3]
    print(f"{name}: {size / 1024:.0f} KB")

error = np.abs(built - stages[7]) * 255
flat = np.dstack([built, np.ones((HEIGHT, WIDTH), np.float32)]).astype(np.float32)
check = bpy.data.images.new("stacked", WIDTH, HEIGHT, alpha=True)
check.pixels.foreach_set(flat.ravel())
check.file_format = "PNG"
check.save(filepath=os.path.join(TMP, "stacked.png"))
print(f"TOTAL {total / 1024:.0f} KB; stacked vs final render: mean {error.mean():.2f}, 99th percentile {np.percentile(error, 99):.1f} of 255")
assert total < 900 * 1024, "over the size budget"
assert error.mean() < 6, "stacking the layers does not reproduce the render"
