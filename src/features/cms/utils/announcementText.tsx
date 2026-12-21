import { Fragment, type ReactNode } from "react";

/**
 * Announcement bar text as the CMS formats it (UAE-G1304): `**words**` are set in bold, everything
 * else is plain text. One reader for every brand and every place the message is shown, so no bar
 * prints the markers ("NEW: **THE SCENT SOCIETY**") and the tooltip or screen-reader text reads the
 * words without them. No other markdown is read: a lone or unclosed `**` stays as typed.
 */
const EMPHASIS = /\*\*(.+?)\*\*/g;

export type AnnouncementPart = { text: string; strong: boolean };

/** The message as plain and bold runs, in order; empty runs are left out. */
export function announcementParts(message: string): AnnouncementPart[] {
  return message
    .split(EMPHASIS)
    .map((text, index) => ({ text, strong: index % 2 === 1 }))
    .filter((part) => part.text.length > 0);
}

/** The words alone, without the bold markers (a tooltip, an accessible name, a comparison key). */
export function announcementPlainText(message: string): string {
  return announcementParts(message)
    .map((part) => part.text)
    .join("");
}

/** The message with its bold runs in `<b>`. */
export function AnnouncementText({ message }: { message: string }): ReactNode {
  return announcementParts(message).map((part, index) =>
    part.strong ? <b key={index}>{part.text}</b> : <Fragment key={index}>{part.text}</Fragment>,
  );
}
