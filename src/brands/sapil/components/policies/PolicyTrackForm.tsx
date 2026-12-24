"use client";

import { useState, type FormEvent } from "react";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { useSapilCopy } from "../../i18n/SapilCopy";

/** "Already ordered? Find it.": the order number opens its tracking page (/track/<number>). */
export function PolicyTrackForm() {
  const t = useSapilCopy();
  const router = useLocaleRouter();
  const [number, setNumber] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    const value = number.trim().replace(/^#/, "");
    router.push(value ? `/track/${encodeURIComponent(value)}` : "/track");
  }
  return (
    <form onSubmit={submit}>
      <div style={{ flex: "1 1 240px" }}>
        <label htmlFor="sp2-order">{t("policies.findLabel")}</label>
        <input id="sp2-order" name="order" type="text" dir="ltr" autoComplete="off" value={number} onChange={(e) => setNumber(e.target.value)} />
      </div>
      <button type="submit" className="sp2-btn sp2-btn--blue">
        {t("policies.findButton")}
      </button>
    </form>
  );
}
