/**
 * Where the chat's real content ends and what "More below" means (UAE-G202).
 *
 * Under the newest answer the chat keeps an empty spacer, so the shopper's message can sit at the top
 * of the window while its answer is still short. That spacer is not content: measured against the
 * scroll height it made "More below" show with nothing below, and tapping it scrolled into the empty
 * space. Everything here measures to the end of the content (the spacer's top) instead.
 */

/** Gap kept between the last content and the window's bottom edge after a jump. */
export const CONTENT_END_MARGIN = 12;

export type ChatView = { scrollTop: number; clientHeight: number };

/** Pixels of real content below the visible part of the chat (0 when the end is on screen). */
export function hiddenContentBelow(view: ChatView, contentEnd: number): number {
  return Math.max(0, contentEnd - view.scrollTop - view.clientHeight);
}

/**
 * Where "More below" / "New reply" scrolls to: the waiting reply's start when there is one, else
 * just past the end of the content, never into the spacer.
 */
export function jumpTarget(view: ChatView, contentEnd: number, replyTop: number | null): number {
  if (replyTop !== null) return Math.max(0, replyTop - CONTENT_END_MARGIN);
  return Math.max(0, contentEnd + CONTENT_END_MARGIN - view.clientHeight);
}

/** An element's top in the scroll coordinates of `list`. */
export function topInList(list: HTMLElement, element: HTMLElement): number {
  return list.scrollTop + element.getBoundingClientRect().top - list.getBoundingClientRect().top;
}
