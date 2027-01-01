"""Renders the opening of the home page: walnut double doors that open onto the room of render-room.py.

  blender --background --python scripts/render-doors.py                    both shapes, then the videos (needs ffmpeg)
  blender --background --python scripts/render-doors.py -- tall             one shape; run "wide" beside it to save time
  blender --background --python scripts/render-doors.py -- draft 0 60 120  a few quick frames in scripts/.room/

Frames that already exist are kept, so an interrupted render carries on. Delete scripts/.room/doors-* to start over.
"""

import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
# The room, its materials, helpers and render settings.
with open(os.path.join(HERE, "render-room.py"), encoding="utf-8") as source:
    exec(source.read())

FPS, SECONDS = 60, 2.8
FRAMES = int(FPS * SECONDS)
SHAPES = {"tall": (720, 1440), "wide": (1600, 900)}
STAGE, UNTIL = 8, 8

# ---------- the doors ----------

W, H, T = 0.82, 2.72, 0.055  # one leaf
Y = FRONT - 0.07  # the closed doors


def fine_walnut(name, axis, seed):
    """Long flowing figure plus fine dark pores, along one axis."""
    mat = material(name, "5A3A25", 0.36, Coat_Weight=0.35, Coat_Roughness=0.18)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    coords = nodes.new("ShaderNodeTexCoord")

    def noise_along(across, along, detail, distortion):
        mapping = nodes.new("ShaderNodeMapping")
        scale = [across] * 3
        scale["xyz".index(axis)] = along
        mapping.inputs["Scale"].default_value = scale
        mapping.inputs["Location"].default_value = (seed * 3.7, seed * 1.9, seed * 5.3)
        links.new(coords.outputs["Object"], mapping.inputs["Vector"])
        node = nodes.new("ShaderNodeTexNoise")
        node.inputs["Scale"].default_value = 1
        node.inputs["Detail"].default_value = detail
        node.inputs["Distortion"].default_value = distortion
        links.new(mapping.outputs["Vector"], node.inputs["Vector"])
        return node.outputs["Fac"]

    figure = nodes.new("ShaderNodeValToRGB")
    stops = figure.color_ramp.elements
    stops[0].position, stops[0].color = 0.3, srgb("3F2617")
    stops[1].position, stops[1].color = 0.72, srgb("9A7052")
    for at, colour in ((0.44, "60432F"), (0.52, "7B5A40"), (0.58, "694A35")):
        stops.new(at).color = srgb(colour)
    links.new(noise_along(11, 0.55, 5, 0.9), figure.inputs["Fac"])

    pores = nodes.new("ShaderNodeMapRange")
    pores.inputs["From Min"].default_value, pores.inputs["From Max"].default_value = 0.36, 0.5
    pores.inputs["To Min"].default_value, pores.inputs["To Max"].default_value = 0.68, 1
    grain = noise_along(210, 5, 3, 0)
    links.new(grain, pores.inputs["Value"])
    mix = nodes.new("ShaderNodeVectorMath")
    mix.operation = "SCALE"
    links.new(figure.outputs["Color"], mix.inputs[0])
    links.new(pores.outputs["Result"], mix.inputs["Scale"])
    links.new(mix.outputs["Vector"], bsdf.inputs["Base Color"])

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.12
    bump.inputs["Distance"].default_value = 0.002
    links.new(grain, bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


seeds = iter(range(1, 200))


def raised(cx, cz, w, h, mat):
    """A panel with a sloped border, proud on both faces."""
    parts = []
    for face in (-1, 1):
        a, b, slope = w / 2, h / 2, 0.055
        low, high = face * 0.008, face * 0.021
        verts = [(x * a, low, z * b) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        verts += [(x * (a - slope), low, z * (b - slope)) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        verts = verts[:4] + [(x, high, z) for x, _, z in verts[4:]]
        faces = [(4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]
        if face > 0:
            faces = [f[::-1] for f in faces]
        obj = mesh("panel", verts, faces, mat, smooth=False, bevel=0.003)
        obj.location = (cx, 0, cz)
        parts.append(obj)
    return parts


def leaf(side):
    """side -1 is the left leaf. Built from its hinge, then hung on an empty that turns."""
    hinge = bpy.data.objects.new("hinge", None)
    scene.collection.objects.link(hinge)
    hinge.location = (side * W, Y, 0.008)
    s = -side  # towards the middle
    parts = []
    stile, rails = 0.125, ((0.0, 0.2), (0.86, 0.14), (1.98, 0.12), (H - 0.13, 0.13))
    for x in (stile / 2, W - stile / 2):
        parts.append(box((s * x, 0, H / 2), (stile, T, H), fine_walnut("stile", "z", next(seeds)), 0.003))
    inner = W - 2 * stile
    for z, h in rails:
        parts.append(box((s * W / 2, 0, z + h / 2), (inner, T - 0.002, h), fine_walnut("rail", "x", next(seeds)), 0.003))
    for (z, h), (above, _) in zip(rails, rails[1:]):
        low, high = z + h, above
        cz, height = (low + high) / 2, high - low
        parts += raised(s * W / 2, cz, inner, height, fine_walnut("panel", "z", next(seeds)))
        # A thin moulding where the panel meets the frame.
        for face in (-1, 1):
            y = face * (T / 2 - 0.006)
            for dx in (-1, 1):
                parts.append(box((s * W / 2 + dx * (inner / 2 - 0.007), y, cz), (0.014, 0.014, height), walnut_z, 0.005))
            for dz in (-1, 1):
                parts.append(box((s * W / 2, y, cz + dz * (height / 2 - 0.007)), (inner, 0.014, 0.014), walnut_x, 0.005))
    # A long brass pull on two posts, on both faces.
    x = s * (W - 0.0625)
    for face in (-1, 1):
        y = face * (T / 2 + 0.055)
        parts.append(tube([(x, y, z) for z in (0.93, 0.935, 1.3, 1.665, 1.67)], [0.009, 0.016, 0.016, 0.016, 0.009], polished, sides=32))
        for z in (1.03, 1.57):
            parts.append(tube([(x, face * T / 2, z), (x, y, z)], 0.009, polished, sides=24))
            parts.append(tube([(x, face * T / 2, z), (x, face * (T / 2 + 0.006), z)], 0.022, polished, sides=32))
    for z in (0.3, 1.36, 2.42):
        parts.append(tube([(0, T / 2 + 0.004, z - 0.055), (0, T / 2 + 0.004, z + 0.055)], 0.009, polished, sides=20))
    if side < 0:  # the lip that covers the gap between the leaves
        parts.append(box((s * (W + 0.004), -T / 2 - 0.005, H / 2), (0.036, 0.012, H), fine_walnut("lip", "z", next(seeds)), 0.003))
    for part in parts:
        part.parent = hinge
    return hinge


polished = material("polished-brass", "C39A58", 0.2, Metallic=1.0)
leaves = [(leaf(-1), -1), (leaf(1), 1)]

# ---------- the hall outside ----------

hall_wall = textured("hall-wall", "8C7763", "A08A74", noise_scale=1.5, rough=0.92, bump=0.25, bump_scale=70, distortion=0.5)
stone = textured("hall-floor", "4A3F36", "63564A", noise_scale=1.3, rough=0.22, bump=0.02, bump_scale=30, distortion=1.4)
SIDE, TOP, BACK = 3.4, 4.3, -13.0
OPEN_W, OPEN_H = W + 0.012, H + 0.02
for s in (-1, 1):
    box((s * (OPEN_W + SIDE) / 2, FRONT - 0.07, TOP / 2), (SIDE - OPEN_W, 0.14, TOP), hall_wall, 0)
    box((s * (SIDE + 0.05), (FRONT + BACK) / 2, TOP / 2), (0.1, FRONT - BACK, TOP), hall_wall, 0)
box((0, FRONT - 0.07, (OPEN_H + TOP) / 2), (OPEN_W * 2, 0.14, TOP - OPEN_H), hall_wall, 0)
box((0, (FRONT + BACK) / 2, TOP + 0.05), (SIDE * 2, FRONT - BACK, 0.1), hall_wall, 0)
box((0, BACK, TOP / 2), (SIDE * 2, 0.1, TOP), hall_wall, 0)
# A hair higher than the room's boards, which run on underneath.
box((0, (FRONT - 0.07 + BACK) / 2, -0.044), (SIDE * 2, FRONT - 0.07 - BACK, 0.1), stone, 0)
# Walnut casing in two steps, with a crown, and a brass threshold.
for s in (-1, 1):
    box((s * (OPEN_W + 0.07), FRONT - 0.16, OPEN_H / 2 + 0.07), (0.14, 0.05, OPEN_H + 0.14), fine_walnut("casing", "z", next(seeds)), 0.008)
    box((s * (OPEN_W + 0.125), FRONT - 0.18, OPEN_H / 2 + 0.07), (0.035, 0.07, OPEN_H + 0.14), fine_walnut("casing", "z", next(seeds)), 0.01)
    box((s * (OPEN_W + 0.004), FRONT - 0.07, OPEN_H / 2), (0.012, 0.15, OPEN_H), walnut_z, 0)
box((0, FRONT - 0.16, OPEN_H + 0.07), (OPEN_W * 2, 0.05, 0.14), fine_walnut("casing", "x", next(seeds)), 0.008)
box((0, FRONT - 0.19, OPEN_H + 0.165), (OPEN_W * 2 + 0.36, 0.1, 0.05), fine_walnut("crown", "x", next(seeds)), 0.012)
box((0, FRONT - 0.07, 0.003), (OPEN_W * 2, 0.14, 0.01), polished, 0.002)
# Stops: the closed doors rest against them, so no light leaks round the edges.
for s in (-1, 1):
    box((s * (OPEN_W - 0.008), FRONT - 0.119, OPEN_H / 2), (0.032, 0.036, OPEN_H), fine_walnut("stop", "z", next(seeds)), 0.004)
box((0, FRONT - 0.119, OPEN_H - 0.014), (OPEN_W * 2, 0.036, 0.034), fine_walnut("stop", "x", next(seeds)), 0.004)
for s in (-1, 1):
    base = OPEN_W + 0.15
    box((s * (base + SIDE) / 2, FRONT - 0.152, 0.07), (SIDE - base, 0.024, 0.14), walnut_x, 0.005)

# Dusk outside, so the light of the room does the work. Two wall lamps and a soft key on the wood.
for s in (-1, 1):
    x, z = s * 1.62, 1.95
    tube([(x, FRONT - 0.23, z - 0.16), (x, FRONT - 0.23, z + 0.16)], 0.035, glow("lamp", "FFCB8A", 5), sides=24)
    for dz in (-0.17, 0.17):
        tube([(x, FRONT - 0.23, z + dz - 0.012), (x, FRONT - 0.23, z + dz + 0.012)], 0.043, polished, sides=32)
    box((x, FRONT - 0.17, z), (0.05, 0.06, 0.1), polished, 0.006)
    point((x, FRONT - 0.36, z), 9, "FFB870", 0.06)
area((-1.6, FRONT - 3.2, 3.7), 1.8, 125, "FFE2BE", (math.radians(48), 0, math.radians(-26)))
area((2.4, FRONT - 2.4, 2.6), 1.2, 34, "F3E6D6", (math.radians(70), 0, math.radians(48)))
# The room is what waits inside: brighter, and spilling out through the gap.
area((0, FRONT + 0.7, 2.75), 1.5, 55, "FFD9A0", (math.radians(-28), 0, 0), 0.5)

# ---------- the move ----------


def ease(t, a, b):
    """0 to 1 between a and b seconds, with no jolt at either end."""
    t = min(1, max(0, (t - a) / (b - a)))
    return t * t * t * (t * (6 * t - 15) + 10)


def pose(frame):
    t = frame / FPS
    turn = 5 * ease(t, 0.0, 0.7) + 97 * ease(t, 0.3, 2.35)
    for hinge, side in leaves:
        lag = 1 if side < 0 else 0.985  # two hands, not a machine
        hinge.rotation_euler.z = math.radians(turn * lag) * -side
    walk = ease(t, 0.35, 3.5)
    cam.location = (0, -9.75 + 4.75 * walk, 1.46 + 0.04 * walk)


scene.render.fps = FPS
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 0.5
scene.render.use_persistent_data = True
scene.cycles.samples = 40
scene.cycles.adaptive_threshold = 0.04
scene.cycles.max_bounces = 6
settings.color_mode = "RGB"
for obj, first in stage_of.items():
    obj.hide_render = not (first <= 8 <= stage_until[obj])
for frame in range(FRAMES + 1):
    pose(frame)
    cam.keyframe_insert("location", frame=frame)
    for hinge, _ in leaves:
        hinge.keyframe_insert("rotation_euler", index=2, frame=frame)

wanted = [int(a) for a in sys.argv[sys.argv.index("draft") + 1 :]] if DRAFT else [*range(0, FRAMES, 2), *range(1, FRAMES, 2)]
shapes = [item for item in SHAPES.items() if not {"tall", "wide"} & set(sys.argv) or item[0] in sys.argv]
for shape, (width, height) in shapes:
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 60 if DRAFT else 100
    folder = os.path.join(TMP, f"doors-{'draft-' if DRAFT else ''}{shape}")
    os.makedirs(folder, exist_ok=True)
    for frame in wanted:
        path = os.path.join(folder, f"{frame:04d}.png")
        if os.path.exists(path) and not DRAFT:
            continue
        scene.frame_set(frame)
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
if DRAFT:
    sys.exit(0)

target = os.path.join(ROOT, "public", "doors")
os.makedirs(target, exist_ok=True)
for shape, _ in shapes:
    frames = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", os.path.join(TMP, f"doors-{shape}", "%04d.png")]
    colour = ["-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
    out = os.path.join(target, shape)
    subprocess.run([*frames, *colour, "-c:v", "libx264", "-preset", "veryslow", "-crf", "25", "-movflags", "+faststart", f"{out}.mp4"], check=True)
    subprocess.run([*frames, *colour, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "42", "-row-mt", "1", "-cpu-used", "1", f"{out}.webm"], check=True)
    subprocess.run([*frames, "-frames:v", "1", "-c:v", "libwebp", "-quality", "80", f"{out}.webp"], check=True)
    for kind in ("mp4", "webm", "webp"):
        print(f"{shape}.{kind}: {os.path.getsize(f'{out}.{kind}') / 1024:.0f} KB")
