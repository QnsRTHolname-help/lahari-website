/** The four steps of the room scene. Rendered by scripts/render-story.py; same-size squares that stack in place. */
const file = (name: string) => `/room-story/${name}.webp`;

/** The room with the shadows of its furniture, and without. */
export const ROOM = { shaded: file("room-shaded"), bare: file("room") };
/** The rug without the shadows of what stands on it, for when it is in the air. */
export const BARE_RUG = file("rug-bare");
/** Back to front. */
export const FURNITURE = ["rug", "sideboard", "plant", "sofa", "table", "chair"].map(file);

// Not in D1 yet: each needs a key in the admin panel (suggested: room_step_1 to room_step_4).
export const ROOM_STEPS = [
  { text: "One team for the room and everything in it", images: [ROOM.shaded, ...FURNITURE] },
  { text: "Lift the furniture out, and this is our interior work", images: [ROOM.bare] },
  { text: "Lift the room away, and this is our furniture", images: FURNITURE },
  { text: "Bring them together, and it\u2019s a home", images: [ROOM.shaded, ...FURNITURE] },
];
