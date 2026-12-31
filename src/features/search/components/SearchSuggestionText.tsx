import { foldSearchWords } from "../utils/foldSearchWords";

/**
 * A completion of what is typed, with the words still to come in medium weight ("shaghaf **oud**"),
 * as search fields show it. The text itself is the server's, shown as it came.
 */
export function SearchSuggestionText({ text, typed }: { text: string; typed: string }) {
  const typedWords = foldSearchWords(typed);
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <bdi>
      {words.map((word, index) => {
        const known = index < typedWords.length - 1 && foldSearchWords(word)[0] === typedWords[index];
        return (
          <span key={`${word}-${index}`} className={known ? undefined : "font-medium"}>
            {index ? " " : null}
            {word}
          </span>
        );
      })}
    </bdi>
  );
}
