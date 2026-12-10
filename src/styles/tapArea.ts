/**
 * A small text link or button with a 44px tap area that takes no extra room (UAE-G871): padding
 * grows the area that answers a tap, an equal negative margin keeps the layout where it was. Works on
 * inline links inside a sentence too (their vertical padding is tappable but moves no line).
 */
export const tapArea = "py-[13px] -my-[13px] px-1.5 -mx-1.5";

/**
 * The same 44px tap area as an invisible layer, for a link whose look depends on its own box (an
 * underline drawn as a bottom border): the box stays as it is.
 */
export const tapAreaOverlay =
  "relative after:absolute after:-inset-x-1.5 after:-inset-y-[13px] after:content-['']";
