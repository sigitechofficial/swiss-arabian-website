"use client";

import { useEffect, useSyncExternalStore } from "react";
import { KeyedError } from "@/lib/i18n/keyedError";

/**
 * The bag is locked for the seconds a payment is being sent on this page, so a stray click cannot
 * cancel it (the server cancels an open payment when its bag changes; Azure dev 2026-12-22, order
 * URD1-MXZ352V4-F201FA). Nothing more: a shopper who has not paid can always change the bag (owner,
 * 2026-12-23), so leaving the page ends every lock (`useBagLockScope`).
 *
 * Each step holds the lock under its own name, so one ending never opens it for another:
 * - `placing`: checkout is placing the order, or leaving for the payment page;
 * - `card`: a card form is paying;
 * - `wallet`: a wallet button is paying.
 *
 * Kept in memory only: a reload starts unlocked, where the held order's own rules apply.
 */
export type BagLockHolder = "placing" | "card" | "wallet";

/**
 * How long a lock waits for a card form that never answers (its frame died, the bank's page was left):
 * a lost answer must not keep the bag closed for good.
 */
export const PAYMENT_ANSWER_LIMIT_MS = 30_000;

/** Who holds the lock, with the timer that ends it when no answer comes (null: always answers). */
const holders = new Map<BagLockHolder, ReturnType<typeof setTimeout> | null>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

/** Locks the bag; `limitMs`: opens it by itself after this long. Locking again starts the limit anew. */
export function lockBag(holder: BagLockHolder, { limitMs }: { limitMs?: number } = {}): void {
  stopTimer(holder);
  const isNew = !holders.has(holder);
  holders.set(holder, limitMs ? setTimeout(() => unlockBag(holder), limitMs) : null);
  if (isNew) notify();
}

export function unlockBag(holder: BagLockHolder): void {
  stopTimer(holder);
  if (holders.delete(holder)) notify();
}

/** Opens the bag whoever held it: the page that was paying is gone. */
export function releaseBagLocks(): void {
  for (const holder of [...holders.keys()]) unlockBag(holder);
}

/** For the page that pays: its locks end when the shopper leaves it, whatever the payment does. */
export function useBagLockScope(): void {
  useEffect(() => releaseBagLocks, []);
}

function stopTimer(holder: BagLockHolder): void {
  const timer = holders.get(holder);
  if (timer) clearTimeout(timer);
}

export function bagLocked(): boolean {
  return holders.size > 0;
}

/** What the shopper reads when they try to change the bag while it is locked. */
export function bagLockedError(): KeyedError {
  return new KeyedError("error.bagPaying");
}

/** Every call that changes the bag asks this first. */
export function assertBagUnlocked(): void {
  if (bagLocked()) throw bagLockedError();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useBagLocked(): boolean {
  return useSyncExternalStore(subscribe, bagLocked, () => false);
}
