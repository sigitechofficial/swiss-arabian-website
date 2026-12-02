"use client";

import { useEffect, useState } from "react";
import { ReplyText } from "./ReplyText";

/** How often the next words appear while an answer is written (ms). */
const STEP_MS = 30;

/** The end of the next word after `from` (the text up to it reads as whole words). */
function nextWordEnd(text: string, from: number, words: number): number {
  let at = from;
  for (let i = 0; i < words && at < text.length; i += 1) {
    while (at < text.length && /\s/.test(text[at])) at += 1;
    while (at < text.length && !/\s/.test(text[at])) at += 1;
  }
  return at;
}

const prefersLessMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;

/**
 * The text of an answer while it is written (G66): the checked sentences that have arrived are written out
 * word by word at a reading pace, faster when more is waiting, so the answer flows instead of jumping a
 * sentence at a time. Only text that has arrived is shown; when the answer is done, the rest is written out
 * the same way. Shown whole for a shopper whose device asks for less motion.
 */
export function WritingText({
  text,
  names,
  writing,
  onWritten,
}: {
  text: string;
  names?: string[];
  writing: boolean;
  /** Called once the whole answer is on screen (the answer is complete and written out). */
  onWritten?: () => void;
}) {
  // Only an answer that is being written now is written out; an earlier one (a reopened chat) is shown whole.
  const [lessMotion] = useState(prefersLessMotion);
  const [shown, setShown] = useState(() => (writing && !lessMotion ? 0 : text.length));
  const target = text.length;
  useEffect(() => {
    if (lessMotion || shown >= target) return;
    // One word a step, more when a long piece is waiting (never slower than the text arrives).
    const waiting = target - shown;
    const words = waiting > 240 ? 4 : waiting > 120 ? 2 : 1;
    const timer = window.setTimeout(() => setShown((s) => Math.min(target, nextWordEnd(text, s, words))), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [lessMotion, shown, target, text]);
  const done = !writing && (lessMotion || shown >= target);
  useEffect(() => {
    if (done) onWritten?.();
  }, [done, onWritten]);
  // The final answer can be a little shorter than what was written (trimmed): never past its end.
  return <ReplyText text={lessMotion ? text : text.slice(0, Math.min(shown, target))} names={names} />;
}
