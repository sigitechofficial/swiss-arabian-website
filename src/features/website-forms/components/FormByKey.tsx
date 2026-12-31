"use client";

import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useFormByKey } from "../hooks/useFormByKey";
import { FormCard } from "./FormCard";

/** A form of Website → Forms where only its key is known: in a message staff designed. Nothing while it is off. */
export function FormByKey({ formKey, className, onSent }: { formKey: string; className?: string; onSent?: () => void }) {
  const t = useShopCopy();
  const { form, waiting, zoneCode } = useFormByKey(formKey);
  if (waiting) return <div role="status" aria-label={t("loadingLabel.page")} className="h-60 animate-pulse rounded-2xl bg-black/5 motion-reduce:animate-none" />;
  return form ? <FormCard among wideTexts form={form} zoneCode={zoneCode} className={className} onSent={onSent} /> : null;
}
