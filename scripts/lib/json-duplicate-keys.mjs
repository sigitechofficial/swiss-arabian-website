/**
 * UAE-G1266: keys that appear twice in one JSON object. `JSON.parse` keeps the last of two equal
 * keys without a word, so a merge that adds the same block twice (or two different texts for one
 * key) passes every check built on it. This reads the text itself.
 *
 * The same file, byte for byte, is in the website and the admin (`scripts/lib/`), with the same
 * spec cases: change both together.
 *
 * @param {string} text JSON text (a byte order mark is ignored)
 * @returns {Array<{ path: string; key: string; lines: number[] }>} each repeated key with the
 *   dotted path of the object holding it ("" for the top level) and every line it is on
 */
export function duplicateJsonKeys(text) {
  const source = text.replace(/^\uFEFF/, "");
  /** One entry per open object or array: its own path, and for objects the keys seen so far. */
  const stack = [];
  const found = new Map();
  let line = 1;
  let i = 0;
  /** The last key read in the current object, waiting for its value. */
  let pendingKey = null;

  const readString = () => {
    // source[i] is the opening quote.
    let value = "";
    i += 1;
    while (i < source.length) {
      const ch = source[i];
      if (ch === "\\") {
        const next = source[i + 1];
        if (next === "u") {
          value += String.fromCharCode(parseInt(source.slice(i + 2, i + 6), 16));
          i += 6;
          continue;
        }
        const escapes = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f" };
        value += escapes[next] ?? next;
        i += 2;
        continue;
      }
      if (ch === '"') {
        i += 1;
        return value;
      }
      if (ch === "\n") line += 1;
      value += ch;
      i += 1;
    }
    return value;
  };

  const pathOf = (frame) => frame?.path ?? "";
  const childPath = (frame, key) => (pathOf(frame) ? `${pathOf(frame)}.${key}` : key);

  while (i < source.length) {
    const ch = source[i];
    if (ch === "\n") {
      line += 1;
      i += 1;
      continue;
    }
    if (ch === '"') {
      const startLine = line;
      const value = readString();
      const frame = stack[stack.length - 1];
      // A string in an object that is followed by ':' is a key.
      let j = i;
      while (j < source.length && /\s/.test(source[j])) j += 1;
      if (frame?.type === "object" && source[j] === ":") {
        const lines = frame.keys.get(value);
        if (lines) {
          lines.push(startLine);
          found.set(`${frame.path}\u0000${value}`, { path: frame.path, key: value, lines });
        } else {
          frame.keys.set(value, [startLine]);
        }
        pendingKey = value;
      }
      continue;
    }
    if (ch === "{" || ch === "[") {
      const frame = stack[stack.length - 1];
      const own =
        frame === undefined
          ? ""
          : frame.type === "object"
            ? childPath(frame, pendingKey ?? "")
            : childPath(frame, String(frame.index));
      stack.push(ch === "{" ? { type: "object", path: own, keys: new Map() } : { type: "array", path: own, index: 0 });
      pendingKey = null;
      i += 1;
      continue;
    }
    if (ch === "}" || ch === "]") {
      stack.pop();
      i += 1;
      continue;
    }
    if (ch === ",") {
      const frame = stack[stack.length - 1];
      if (frame?.type === "array") frame.index += 1;
      pendingKey = null;
    }
    i += 1;
  }
  return [...found.values()];
}

/** One line per repeated key, for a check's error list. */
export function describeDuplicateKeys(file, duplicates) {
  return duplicates.map(
    ({ path, key, lines }) => `${file}: key "${path ? `${path}.` : ""}${key}" appears ${lines.length} times (lines ${lines.join(", ")}); JSON keeps only the last`,
  );
}
