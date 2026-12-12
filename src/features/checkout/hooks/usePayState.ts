"use client";

import { useSyncExternalStore } from "react";
import { payStateSnapshot, serverPayStateSnapshot, subscribePayState } from "../utils/inlineCardState";

/** The on-page card form's state and whether a bag change is being priced (see inlineCardState). */
export function usePayState() {
  return useSyncExternalStore(subscribePayState, payStateSnapshot, serverPayStateSnapshot);
}
