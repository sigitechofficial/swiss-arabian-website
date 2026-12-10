import type { KeyboardEvent as ReactKeyboardEvent } from "react";

/**
 * Escape in the chat closes it (UAE-G249). On phones the panel sits in the site's modal dialog
 * (UAE-G882), which handles Escape, Back and focus itself; beside the page on wider screens the
 * panel handles Escape here. Escape pressed on the page outside the chat leaves it open.
 */
export function closeOnEscape(close: () => void) {
  return (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    close();
  };
}
