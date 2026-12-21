import { describe, expect, it } from "vitest";
import { checkPhotoFile, looksLikePhoto } from "./afterSalesPhotos";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const JPEG = [0xff, 0xd8, 0xff, 0xe0];
const WEBP = [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50];

describe("photo checks", () => {
  it("knows JPEG, PNG and WebP by their first bytes", () => {
    expect(looksLikePhoto(new Uint8Array(PNG))).toBe(true);
    expect(looksLikePhoto(new Uint8Array(JPEG))).toBe(true);
    expect(looksLikePhoto(new Uint8Array(WEBP))).toBe(true);
    expect(looksLikePhoto(new TextEncoder().encode("hello world!"))).toBe(false);
  });

  it("refuses a text file renamed to .png", async () => {
    const fake = new File(["hello"], "fake.png", { type: "image/png" });
    await expect(checkPhotoFile(fake)).resolves.toBe("notAnImage");
  });

  it("accepts a real picture", async () => {
    const real = new File([new Uint8Array(PNG)], "real.png", { type: "image/png" });
    await expect(checkPhotoFile(real)).resolves.toBeNull();
  });
});
