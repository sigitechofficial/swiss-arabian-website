/**
 * The shop's ad events, told to every ad pixel the market has on. Each call is true when at least
 * one pixel took the event (sent, or waiting for its id).
 */
import type { AdItem } from "./adPixel";
import {
  metaAddToCart,
  metaFormSent,
  metaInitiateCheckout,
  metaPageView,
  metaPurchase,
  metaSearch,
  metaViewContent,
} from "./metaPixel";
import {
  snapAddToCart,
  snapFormSent,
  snapPageView,
  snapPurchase,
  snapSearch,
  snapStartCheckout,
  snapViewContent,
} from "./snapPixel";
import {
  tiktokAddToCart,
  tiktokFormSent,
  tiktokInitiateCheckout,
  tiktokPageView,
  tiktokPurchase,
  tiktokSearch,
  tiktokViewContent,
} from "./tiktokPixel";

/** Every pixel is told (the arguments are all evaluated), then whether any of them took it. */
const anyTook = (...taken: boolean[]): boolean => taken.includes(true);

export function adPageView(): boolean {
  return anyTook(metaPageView(), tiktokPageView(), snapPageView());
}

export function adViewContent(item: AdItem, currency: string | null | undefined): boolean {
  return anyTook(
    metaViewContent(item, currency),
    tiktokViewContent(item, currency),
    snapViewContent(item, currency),
  );
}

export function adAddToCart(items: AdItem[], currency: string | null | undefined): boolean {
  return anyTook(
    metaAddToCart(items, currency),
    tiktokAddToCart(items, currency),
    snapAddToCart(items, currency),
  );
}

export function adInitiateCheckout(
  items: AdItem[],
  value: number | null | undefined,
  currency: string | null | undefined,
): boolean {
  return anyTook(
    metaInitiateCheckout(items, value, currency),
    tiktokInitiateCheckout(items, value, currency),
    snapStartCheckout(items, value, currency),
  );
}

export function adSearch(term: string): boolean {
  return anyTook(metaSearch(term), tiktokSearch(term), snapSearch(term));
}

/** A website form was sent (`formKey`: which one). Nothing of what was written in it. */
export function adFormSent(formKey: string): boolean {
  return anyTook(metaFormSent(formKey), tiktokFormSent(formKey), snapFormSent(formKey));
}

export function adPurchase(orderId: string, items: AdItem[], value: number, currency: string): boolean {
  return anyTook(
    metaPurchase(orderId, items, value, currency),
    tiktokPurchase(orderId, items, value, currency),
    snapPurchase(orderId, items, value, currency),
  );
}
