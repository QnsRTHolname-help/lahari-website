# The home page transformation scene

One 3D-rendered room as same-size layers (1080 x 1350, WebP), stacked in file-name order.
They are illustrations, not photos of finished work; the page says so under the scene (setting `home_story_note`).

- `01`, `02` and `03` are full frames: bare room, finished walls and floor, lights on.
- `04` to `08` are transparent except what they add, with its shadow.
- Re-render (Blender 5.x, about 5 minutes on a laptop GPU):
  `blender --background --python scripts/render-room.py` (add `-- draft` for one quick preview in `scripts/.room/`).
- Captions are the page words `home_step_1` to `home_step_9`: one per layer, then one for the finished home.
