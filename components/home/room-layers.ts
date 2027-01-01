/** The files in public/room-layers, bottom first. See the README there before swapping them. */
const EXTENSION = "webp";
export const ROOM_LAYERS = [
  "01-empty-room",
  "02-walls",
  "03-lighting",
  "04-rug",
  "05-sofa",
  "06-table",
  "07-storage-and-art",
  "08-chair-and-plant",
].map((name) => `/room-layers/${name}.${EXTENSION}`);
