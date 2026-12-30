"use client";

import { useEffect, useState } from "react";
import { isOptimizableImageSrc } from "@/lib/images/remoteImagePatterns";

/** The pastel drawn from each picture, once per page view. */
const tints = new Map<string, string | null>();

type Rgb = [number, number, number];

function toHsl([r, g, b]: Rgb): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === rn ? (gn - bn) / d + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
  return [h * 60, s, l];
}

/**
 * The picture's own colour as a soft background (owner 2026-12-30: "take the colour from the product
 * image rather than random pastels"): the hue most of its coloured pixels share, lightened to a pastel.
 * Transparent, near-white and near-grey pixels (the backdrop, glass, highlights) do not count. Null when
 * the picture has no clear colour (a clear or white bottle): the caller keeps its own tint.
 */
export function pastelFromPixels(data: Uint8ClampedArray): string | null {
  const buckets = new Map<number, { weight: number; h: number; s: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const [h, s, l] = toHsl([data[i], data[i + 1], data[i + 2]]);
    if (s < 0.25 || l > 0.9 || l < 0.12) continue;
    const key = Math.round(h / 20) % 18;
    const weight = s;
    const bucket = buckets.get(key) ?? { weight: 0, h: 0, s: 0 };
    bucket.weight += weight;
    bucket.h += h * weight;
    bucket.s += s * weight;
    buckets.set(key, bucket);
  }
  let best: { weight: number; h: number; s: number } | null = null;
  for (const bucket of buckets.values()) if (!best || bucket.weight > best.weight) best = bucket;
  // Too few coloured pixels to say (under 3% of a 32×32 sample): no tint of its own.
  if (!best || best.weight < 30) return null;
  const hue = Math.round(best.h / best.weight);
  const saturation = Math.round(Math.min(best.s / best.weight, 0.6) * 100);
  return `hsl(${hue} ${saturation}% 92%)`;
}

function readTint(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 32;
        canvas.height = 32;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return resolve(null);
        context.drawImage(image, 0, 0, 32, 32);
        resolve(pastelFromPixels(context.getImageData(0, 0, 32, 32).data));
      } catch {
        resolve(null);
      }
    };
    image.onerror = () => resolve(null);
    image.src = `/_next/image?url=${encodeURIComponent(src)}&w=64&q=75`;
  });
}

/**
 * A pastel for each picture, from this site's own image service (same origin, so the browser may read its
 * pixels): `null` until it is known, for a picture from elsewhere, or when it has no clear colour.
 */
export function useImageTints(sources: readonly (string | null | undefined)[]): (string | null)[] {
  const key = sources.map((src) => src ?? "").join("\n");
  const [, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    const pending = sources.filter((src): src is string => Boolean(src) && isOptimizableImageSrc(src!) && !tints.has(src!));
    for (const src of pending) {
      void readTint(src).then((value) => {
        tints.set(src, value);
        if (live) setVersion((v) => v + 1);
      });
    }
    return () => {
      live = false;
    };
    // The list's content, not its identity, decides what to read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return sources.map((src) => (src ? (tints.get(src) ?? null) : null));
}
