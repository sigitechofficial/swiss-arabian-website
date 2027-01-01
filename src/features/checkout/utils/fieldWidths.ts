/**
 * How wide each address field is in the checkout's 6-column grid (`addressGrid`). Two fields share a
 * row from a large phone up. Where the form is wide enough, a row of three takes the fields that would
 * leave one alone: City, State and ZIP code.
 */
export const FULL_WIDTH = "col-span-full";
export const HALF_WIDTH = "col-span-full min-[480px]:col-span-3";
const THIRD_WIDTH = `${HALF_WIDTH} min-[600px]:max-[860px]:col-span-2 min-[1200px]:col-span-2`;
/** The last of three: under the other two, on its own row, where the form is narrow. */
const LAST_THIRD_WIDTH = "col-span-full min-[600px]:max-[860px]:col-span-2 min-[1200px]:col-span-2";
/**
 * Floor and flat are a few characters each: side by side on a small phone too. At the row's end, so
 * the boxes stay level when one label takes two lines.
 */
const SHORT_PAIR_WIDTH = "col-span-3 self-end";
/**
 * Fields whose label needs more room: they share a row only where it fits on one line, or their box
 * would sit lower than its neighbour's. Just above 860px the order summary stands beside the form, so
 * the form is narrow again there.
 */
const LONG_LABEL_WIDTH: Readonly<Record<string, string>> = {
  additionalNumber: "col-span-full min-[500px]:max-[860px]:col-span-3 min-[980px]:col-span-3",
  shortAddress: "col-span-full min-[720px]:max-[860px]:col-span-3 min-[1200px]:col-span-3",
};

/** The street lines always take a whole row. */
const WHOLE_ROW = new Set(["address1", "address2"]);

/** The width of each field, for the fields of a form in the order they are shown. */
export function fieldWidths(keys: readonly string[]): Record<string, string> {
  const widths: Record<string, string> = {};
  const place = (run: string[]) => {
    for (let at = 0; at < run.length; at += 2) {
      const row = run.slice(at, at + 2);
      const long = row.find((key) => LONG_LABEL_WIDTH[key]);
      for (const key of row) widths[key] = long ? LONG_LABEL_WIDTH[long]! : HALF_WIDTH;
    }
    const floor = run.indexOf("floor");
    const paired = run.length % 2 === 0 || run.length === 1 ? run.length : run.length - 3;
    if (run.length === 1) widths[run[0]!] = FULL_WIDTH;
    else if (paired < run.length) {
      const [first, second, last] = run.slice(-3) as [string, string, string];
      widths[first] = THIRD_WIDTH;
      widths[second] = THIRD_WIDTH;
      widths[last] = LAST_THIRD_WIDTH;
    }
    // Only where the two are on one row of their own.
    if (floor >= 0 && floor % 2 === 0 && floor + 1 < paired && run[floor + 1] === "flat") {
      widths.floor = SHORT_PAIR_WIDTH;
      widths.flat = SHORT_PAIR_WIDTH;
    }
  };
  let run: string[] = [];
  for (const key of keys) {
    if (!WHOLE_ROW.has(key)) {
      run.push(key);
      continue;
    }
    widths[key] = FULL_WIDTH;
    place(run);
    run = [];
  }
  place(run);
  return widths;
}
