"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { formatMoney } from "@/lib/format/money";
import type { BundleLinePill as Pill } from "../utils/setBundlePresentation";

/**
 * A bag line's one bundle pill (QA-122), sized to its words: "Part of a bundle · 15% off", or while a
 * group is still missing, "Bundle · add 1 Hair mist" (the group's name in the page language). Replaces
 * two pills of the server's English team text, the second stretched across the row.
 */
export function BundleLinePill({ pill, className }: { pill: Pill | null; className?: string }) {
  const t = useShopCopy();
  if (!pill) return null;
  const complete = pill.kind === "part" || pill.kind === "partSetPrice";
  const text =
    pill.kind === "part"
      ? t("bundle.pill.part", { percent: pill.percentOff })
      : pill.kind === "partSetPrice"
        ? t("bundle.pill.partSetPrice", { amount: formatMoney(Number(pill.amount), pill.currency) || pill.amount })
        : pill.kind === "pending"
          ? pill.missing
            ? t("bundle.pill.addNamed", { count: pill.stillNeeded, name: pill.missing })
            : t("bundle.pill.add", { count: pill.stillNeeded })
          : pill.text;
  return (
    <p className={`m-0 ${className ?? ""}`}>
      <span
        className={`inline-flex max-w-full items-center rounded-full px-2 py-0.5 text-caption leading-[1.4] font-semibold tracking-[0.02em] ${
          complete ? "bg-copper text-white" : "bg-copper/10 text-copper"
        }`}
      >
        <bdi className="min-w-0">{text}</bdi>
      </span>
    </p>
  );
}
