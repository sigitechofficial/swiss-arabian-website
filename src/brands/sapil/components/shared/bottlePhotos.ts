"use client";

import { useCallback, useState, type SyntheticEvent } from "react";

/**
 * Stacked bottles need photos cut out of their background. Some stores only have scene photos
 * (a bottle on a table), and stacked those are overlapping squares. Nothing in the catalogue says
 * which kind a photo is, so the loaded photo itself is asked: are its edges see-through?
 */
export type PhotoKind = "cutout" | "scene" | "failed";

export type BottlePhotos<T> =
  | { mode: "pending"; shown: T[] }
  | { mode: "bottles"; shown: T[] }
  | { mode: "scene"; shown: T[] };

const SIZE = 24;
const CLEAR_ALPHA = 32;
/** A bottle may touch an edge (a tall cap, a wide base is not read at all), so not every point must be clear. */
const CLEAR_SHARE = 0.7;

/** `rgba`: a SIZE × SIZE picture. Reads the top, left and right edges. */
export function kindFromPixels(rgba: ArrayLike<number>): PhotoKind {
  let clear = 0;
  let read = 0;
  const point = (x: number, y: number) => {
    read += 1;
    if (rgba[(y * SIZE + x) * 4 + 3]! < CLEAR_ALPHA) clear += 1;
  };
  for (let i = 0; i < SIZE; i += 1) {
    point(i, 0);
    point(0, i);
    point(SIZE - 1, i);
  }
  return clear / read >= CLEAR_SHARE ? "cutout" : "scene";
}

function kindOfImage(img: HTMLImageElement): PhotoKind {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return "cutout";
    context.drawImage(img, 0, 0, SIZE, SIZE);
    return kindFromPixels(context.getImageData(0, 0, SIZE, SIZE).data);
  } catch {
    // A photo served straight from another address may not be read: keep the bottles.
    return "cutout";
  }
}

/** What to show: the cut-out bottles there are; with none, the first photo alone. */
export function chooseBottlePhotos<T>(
  items: readonly T[],
  srcOf: (item: T) => string,
  kinds: Readonly<Record<string, PhotoKind>>,
): BottlePhotos<T> {
  if (items.some((item) => !kinds[srcOf(item)])) return { mode: "pending", shown: [...items] };
  const bottles = items.filter((item) => kinds[srcOf(item)] === "cutout");
  if (bottles.length) return { mode: "bottles", shown: bottles };
  return { mode: "scene", shown: items.filter((item) => kinds[srcOf(item)] === "scene").slice(0, 1) };
}

export function useBottlePhotos<T>(items: readonly T[], srcOf: (item: T) => string) {
  const [kinds, setKinds] = useState<Record<string, PhotoKind>>({});
  const learn = useCallback((src: string, kind: PhotoKind) => {
    setKinds((known) => (known[src] ? known : { ...known, [src]: kind }));
  }, []);
  return {
    ...chooseBottlePhotos(items, srcOf, kinds),
    /** Spread on the photo of `src`. */
    readPhoto: (src: string) => ({
      onLoad: (event: SyntheticEvent<HTMLImageElement>) => learn(src, kindOfImage(event.currentTarget)),
      onError: () => learn(src, "failed"),
    }),
  };
}

/** One scene photo in place of the bottles: whole, square, centred, with soft corners. */
export const SCENE_PHOTO =
  "absolute inset-y-0 left-1/2 h-full aspect-square max-w-full [transform:translateX(-50%)] rounded-[20px] overflow-hidden";
