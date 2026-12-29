import { requestSignInNonce } from "../api/auth.service";

/**
 * The single-use number the server gives for a Google / Apple sign-in. Their answer must carry it
 * back, or the server refuses it. One is held per page load and shared by both buttons (only one of
 * them finishes a sign-in), so moving between sign in and sign up asks for no new one.
 */

/** The server accepts a nonce for 10 minutes; ours is replaced earlier, to leave time to finish in the pop-up. */
export const NONCE_USE_WITHIN_MS = 8 * 60_000;

let held: { nonce: string; at: number } | null = null;
let asking: Promise<string> | null = null;

const isOld = (at: number) => Date.now() - at > NONCE_USE_WITHIN_MS;

/** The nonce in hand, else a new one. */
export function signInNonce(): Promise<string> {
  if (held && !isOld(held.at)) return Promise.resolve(held.nonce);
  asking ??= requestSignInNonce()
    .then(({ nonce }) => {
      held = { nonce, at: Date.now() };
      return nonce;
    })
    .finally(() => {
      asking = null;
    });
  return asking;
}

/** The nonce drawn into the buttons is too old to start a sign-in with. */
export function signInNonceIsOld(): boolean {
  return held !== null && isOld(held.at);
}

/** Sent to the server once: never used again, whatever the answer. */
export function spendSignInNonce(): void {
  held = null;
}
