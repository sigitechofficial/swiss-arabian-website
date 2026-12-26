import { titleWords } from "@/lib/i18n/wordCase";

/** A collection's name as a heading says it ("More from Shaghaf"): some are saved with a full stop at the end. */
export function collectionHeadingName(name: string): string {
  return titleWords(name.trim().replace(/\.$/, ""));
}
