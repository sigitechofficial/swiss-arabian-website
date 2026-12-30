"use client";

import { useEffect, useState } from "react";
import { copyText } from "./copyText";

/** Copy a value and say so for a moment. */
export function useCopyText(value: string): { copied: boolean; copy: () => void } {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(id);
  }, [copied]);
  return { copied, copy: () => void copyText(value).then((ok) => ok && setCopied(true)) };
}
