import { beforeEach, describe, expect, it, vi } from "vitest";

const apiGet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/apiClient", () => ({ apiGet }));

import { mapProductDetail } from "./catalog.service";

beforeEach(() => {
  apiGet.mockReset();
});

const photo = (name: string, sortOrder: number) => ({
  url: `https://cdn.example.test/${name}.webp`,
  mediaType: "IMAGE",
  sortOrder,
});

const shown = (media: ReturnType<typeof photo>[]) =>
  (
    mapProductDetail({
      product: { productId: "p-zahra", slug: "zahra", name: "ZAHRA" },
      media,
    } as never)?.imageUrls ?? []
  ).map((url) => url.split("/").pop());

describe("product page photo order", () => {
  it("keeps the backend's order: the photo set as primary in the admin first, even with a later position", () => {
    // The backend lists the gallery main photo first, then by position (ZAHRA in UAE, 21 Dec).
    expect(shown([photo("box", 2), photo("bottle", 1), photo("side", 3)])).toEqual([
      "box.webp",
      "bottle.webp",
      "side.webp",
    ]);
  });

  it("drops a photo listed twice", () => {
    expect(shown([photo("bottle", 1), photo("bottle", 1), photo("box", 2)])).toEqual([
      "bottle.webp",
      "box.webp",
    ]);
  });
});
