/** Decision 1 (21 Dec 2026): the same limits the backend checks, so the shopper hears early. */
export const PHOTO_REASON_CODES = ["DAMAGED_ITEM", "DEFECTIVE_ITEM", "WRONG_ITEM"] as const;
export const MAX_REQUEST_PHOTOS = 5;
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type PhotoProblem = "tooMany" | "tooLarge" | "notAnImage";

/** Photos are offered only for a damaged, faulty or wrong item. */
export function reasonTakesPhotos(reasonCode: string | null | undefined): boolean {
  return Boolean(reasonCode) && (PHOTO_REASON_CODES as readonly string[]).includes(reasonCode as string);
}

/** The file's first bytes say whether it really is a JPEG, PNG or WebP picture, whatever its name. */
export function looksLikePhoto(head: Uint8Array): boolean {
  const starts = (bytes: number[], at = 0) => bytes.every((byte, i) => head[at + i] === byte);
  if (starts([0xff, 0xd8, 0xff])) return true;
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return true;
  return starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8);
}

/** The same checks the backend makes, so a renamed file is refused before anything is sent. */
export async function checkPhotoFile(file: File): Promise<PhotoProblem | null> {
  if (!PHOTO_TYPES.includes(file.type)) return "notAnImage";
  if (file.size > MAX_PHOTO_BYTES) return "tooLarge";
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  return looksLikePhoto(head) ? null : "notAnImage";
}
