/** The first sentence of a text staff typed, by the rules of its language; the whole text where the browser has none. */
export function firstSentence(text: string, language: string): string {
  if (typeof Intl.Segmenter !== "function") return text;
  const [first] = new Intl.Segmenter(language, { granularity: "sentence" }).segment(text);
  return first?.segment.trim() || text;
}
