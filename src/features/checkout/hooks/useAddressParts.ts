"use client";

import { useCallback, useMemo, useState } from "react";
import { partsFromAddress, type AddressFormatField, type AddressPartKey } from "@/features/account/utils/addressRegions";
import type { AddressFields, AddressParts } from "../utils/addressSnapshot";

/**
 * The country's address-format parts (UAE-G827: Kuwait's area, block, street…) of one address on a
 * checkout, joined into its lines when it is sent. What the shopper typed; until then, the parts read
 * back from an address filled in whole (a saved one, or the one given before), so it opens in the same
 * fields it was written in. Lines that do not read back stay lines, also while they are being typed.
 */
export function useAddressParts(fields: AddressFields, format: readonly AddressFormatField[] | null | undefined) {
  const [typed, setTyped] = useState<AddressParts>({});
  const [linesTyped, setLinesTyped] = useState(false);
  const { address1, address2, city } = fields;
  const untouched = !linesTyped && Object.keys(typed).length === 0 && Boolean(address1.trim());
  const read = useMemo(
    () => (untouched ? partsFromAddress(format, { address1, address2, city }) : null),
    [untouched, format, address1, address2, city],
  );
  const reset = useCallback(() => {
    setTyped({});
    setLinesTyped(false);
  }, []);
  return {
    parts: read ?? typed,
    /** They come from the address's own lines: editing one of them replaces those. */
    fromLines: read !== null,
    setPart: (key: AddressPartKey, value: string) =>
      setTyped((prev) => ({ ...(Object.keys(prev).length ? prev : read), [key]: value })),
    /** The shopper types in the two classic lines: they stay lines. */
    keepLines: () => setLinesTyped(true),
    /** Another whole address: what was typed for the one before is not its own. */
    reset,
  };
}
