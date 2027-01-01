export const PHOTO_WIDTHS = [800, 1600] as const;

export function photoUrl(photo: string, width: (typeof PHOTO_WIDTHS)[number]): string {
  return `/media/photos/${photo}-${width}.webp`;
}

/** Only resized photos may be read from the bucket through the public route. */
export function isPhotoFile(file: string): boolean {
  return /^[a-z0-9-]+-(800|1600)\.webp$/.test(file);
}
