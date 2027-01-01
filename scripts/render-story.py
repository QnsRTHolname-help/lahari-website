"""Renders the home page's four-step story: the room of render-room.py as a cutaway model, in separate pieces.

  blender --background --python scripts/render-story.py            full render into public/room-story
  blender --background --python scripts/render-story.py -- draft   the same, small and quick, into scripts/.room/story

Every piece is lit by the whole room but drawn alone, so it looks the same in its place and in the air.
The room and the rug come twice: bare, and with the shadows of the furniture on them.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(HERE, "render-room.py"), encoding="utf-8") as source:
    exec(source.read())

import bmesh

SIZE = 480 if DRAFT else 1200
CUT_Y, CUT_Z = -3.45, 2.78  # the model ends here, towards us and at the top

# ---------- what belongs to whom ----------


def middle(obj):
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    return sum(corners, Vector()) / 8


bpy.context.view_layer.update()
groups = {name: [] for name in ("room", "rug", "sofa", "table", "sideboard", "chair", "plant")}
for obj, first in list(stage_of.items()):
    if not first <= 8 <= stage_until[obj]:
        obj.hide_render = True
        continue
    at = middle(obj)
    if first < 4 or (first == 7 and at.y > -0.06):  # the art and the mirror are part of the walls
        name = "room"
    else:
        name = {4: "rug", 5: "sofa", 6: "table", 7: "sideboard", 8: "chair" if at.x > 0 else "plant"}[first]
    groups[name].append(obj)

# ---------- the cutaway ----------


def slice_off(obj):
    """Cuts a mesh at the front and at the top, and closes the cut."""
    world = obj.matrix_world
    ys, zs = zip(*((world @ Vector(c)).yz for c in obj.bound_box))
    planes = []
    if min(ys) < CUT_Y:
        planes.append((Vector((0, CUT_Y, 0)), Vector((0, -1, 0))))
    if max(zs) > CUT_Z:
        planes.append((Vector((0, 0, CUT_Z)), Vector((0, 0, 1))))
    for point_, normal in planes:
        data = bmesh.new()
        data.from_mesh(obj.data)
        back = world.inverted()
        cut = bmesh.ops.bisect_plane(data, geom=[*data.verts, *data.edges, *data.faces], plane_co=back @ point_, plane_no=back.to_3x3() @ normal, clear_outer=True)
        edges = [e for e in cut["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
        if edges:
            bmesh.ops.holes_fill(data, edges=edges)
        data.to_mesh(obj.data)
        data.free()


for obj in groups["room"]:
    if obj.type != "MESH":
        continue
    if middle(obj).x > HALF - 0.02 or middle(obj).z > 2.79:  # right wall, ceiling, cornice
        obj.hide_render = True
    elif middle(obj).z < -0.03 or (abs(middle(obj).x - PX) < 0.002 and middle(obj).z > 2.5):  # the old slab and lamp cord
        obj.hide_render = True
    elif middle(obj).x < -HALF - 0.5:  # the bright sky panel outside
        obj.visible_camera = False
    else:
        slice_off(obj)

STAGE, UNTIL = 1, 8
before = set(stage_of)
# The slab under the boards, and an arm to carry the lamp now that there is no ceiling.
box((-0.1, CUT_Y / 2 + 0.1, -0.085), (HALF * 2 + 0.2, -CUT_Y + 0.2, 0.128), walnut_x, 0.004)
tube([(PX, PY, 2.55), (PX, PY, PZ + 0.2)], 0.004, charcoal, sides=8)
tube(smooth_path([(PX, -0.004, 2.45), (PX, -0.16, 2.58), (PX, PY + 0.12, 2.62), (PX, PY, 2.55)], 10), 0.009, brass)
tube([(PX, 0, 2.45), (PX, -0.012, 2.45)], 0.04, brass, sides=32)
# Built-in shelves by the window.
Z0, Z1, S0, S1, DEEP = 0.0, 2.42, -3.32, -2.52, 0.3
back = -HALF + 0.004
for y in (S0, S1):
    box((back + DEEP / 2, y, Z1 / 2), (DEEP, 0.034, Z1), walnut_z, 0.004)
levels = (0.05, 0.62, 1.05, 1.46, 1.87, Z1 - 0.017)
for z in levels:
    box((back + DEEP / 2, (S0 + S1) / 2, z), (DEEP, S1 - S0, 0.032), walnut_y, 0.004)
box((back + 0.008, (S0 + S1) / 2, Z1 / 2), (0.012, S1 - S0, Z1), accent, 0)
for dy in (-0.198, 0.198):
    box((back + DEEP + 0.004, (S0 + S1) / 2 + dy, 0.335), (0.02, 0.386, 0.53), walnut_z, 0.004)
    tube([(back + DEEP + 0.03, (S0 + S1) / 2 + dy * 0.16, 0.38), (back + DEEP + 0.03, (S0 + S1) / 2 + dy * 0.16, 0.5)], 0.006, brass)
for z in levels[2:]:
    area((back + DEEP * 0.6, (S0 + S1) / 2, z - 0.025), 0.6, 0.9, "FFC27A", (0, 0, math.radians(90)), 0.03)
spines = [material(f"spine-{i}", c, 0.7) for i, c in enumerate(("8E4224", "D8CBB0", "5C5B39", "B5822F", "6B4A32", "E4DACA", "2F4A45"))]
for z, start, n in ((levels[1], 0.05, 9), (levels[3], 0.34, 9), (levels[4], 0.05, 6)):
    y = S0 + start
    for i in range(n):
        w, h = random.uniform(0.022, 0.042), random.uniform(0.2, 0.29)
        box((back + 0.13, y + w / 2, z + 0.017 + h / 2), (0.17, w, h), spines[(i * 3 + n) % 7], 0.003)
        y += w + 0.002
lathe([(0.001, 0), (0.05, 0), (0.085, 0.07), (0.08, 0.14), (0.035, 0.2), (0.045, 0.23), (0.036, 0.23), (0.026, 0.2)], ceramic, (back + 0.15, S1 - 0.2, levels[1] + 0.016))
lathe([(0.001, 0), (0.07, 0), (0.1, 0.05), (0.105, 0.09), (0.098, 0.09), (0.09, 0.05), (0.001, 0.02)], terracotta, (back + 0.15, S0 + 0.25, levels[2] + 0.016))
lathe([(0.001, 0), (0.045, 0), (0.05, 0.16), (0.02, 0.2), (0.02, 0.27), (0.028, 0.28), (0.001, 0.28)], brass, (back + 0.15, S1 - 0.22, levels[2] + 0.016))
lathe([(0.001, 0), (0.05, 0), (0.07, 0.06), (0.05, 0.13), (0.03, 0.15), (0.034, 0.17), (0.001, 0.17)], ceramic, (back + 0.15, S0 + 0.17, levels[3] + 0.016))
lathe([(0.001, 0), (0.06, 0), (0.09, 0.08), (0.06, 0.17), (0.03, 0.2), (0.036, 0.22), (0.001, 0.22)], terracotta, (back + 0.15, S1 - 0.2, levels[4] + 0.016))
# Open to the sky now, so the light is softer and comes from our side too.
area((2.6, -4.6, 4.2), 2.4, 120, "FFF1DD", tuple((Vector((-0.3, -1.4, 0.6)) - Vector((2.6, -4.6, 4.2))).to_track_quat("-Z", "Y").to_euler()))
groups["room"] += [obj for obj in stage_of if obj not in before]

# ---------- camera ----------

aim = Vector((-0.18, -1.66, 1.02))
turn_, lift = math.radians(41), math.radians(25)
away = Vector((math.sin(turn_) * math.cos(lift), -math.cos(turn_) * math.cos(lift), math.sin(lift)))
cam.location = aim + away * 13
cam.rotation_euler = (-away).to_track_quat("-Z", "Y").to_euler()
cam_data.sensor_fit, cam_data.shift_y = "HORIZONTAL", 0
cam_data.sensor_width, cam_data.lens, cam_data.shift_x = 36, 81, 0.017

scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.cycles.samples = 48 if DRAFT else 320
scene.view_settings.exposure = 0.1
background.inputs["Strength"].default_value = 0.6

# ---------- the pieces ----------

out = os.path.join(TMP, "story") if DRAFT else os.path.join(ROOT, "public", "room-story")
os.makedirs(out, exist_ok=True)
settings.file_format, settings.color_mode, settings.quality = "WEBP", "RGBA", 86
hidden = [obj for obj in groups["room"] if not obj.visible_camera]
furniture = [obj for name, group in groups.items() if name != "room" for obj in group]


def shot(name, seen, without=()):
    """Draws `seen`; everything else still lights and shades it, except `without`, which is gone."""
    for group in groups.values():
        for obj in group:
            obj.visible_camera = obj in seen and obj not in hidden and obj.type == "MESH"
    gone = [obj for obj in without if not obj.hide_render]
    for obj in gone:
        obj.hide_render = True
    scene.render.filepath = os.path.join(out, f"{name}.webp")
    bpy.ops.render.render(write_still=True)
    for obj in gone:
        obj.hide_render = False
    print(f"{name}: {os.path.getsize(scene.render.filepath) / 1024:.0f} KB")


shot("room", set(groups["room"]), furniture)
shot("room-shaded", set(groups["room"]))
shot("rug-bare", set(groups["rug"]), [obj for obj in furniture if obj not in groups["rug"]])
for name, group in groups.items():
    if name != "room":
        shot(name, set(group))
