export type PhotoWidth = 800 | 1600;

export const PHOTO_KEY = /^[a-z0-9-]{1,100}$/;
const PHOTO_FILE = /^[a-z0-9-]+-(800|1600)\.webp$/;

export function photoUrl(photo: string, width: PhotoWidth): string {
  return `/media/${photo}-${width}.webp`;
}

export function photoSrcSet(photo: string): string {
  return `${photoUrl(photo, 800)} 800w, ${photoUrl(photo, 1600)} 1600w`;
}

// The R2 key for a requested file name, or null when it is not a photo name.
export function photoKey(file: string): string | null {
  return PHOTO_FILE.test(file) ? `photos/${file}` : null;
}
