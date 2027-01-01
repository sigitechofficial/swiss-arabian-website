"use client";

import { ContentText } from "@/lib/i18n/ContentLanguage";
import { useFormByKey } from "../hooks/useFormByKey";
import type { FormSectionConfig } from "../utils/formSectionConfig";
import { FormCard } from "./FormCard";

/**
 * A page section with a form of Website → Forms: staff's heading and words, then the form's own card. The
 * whole section is left out while the form is off, so no heading stands without its form.
 */
export function FormSection({ config }: { config: FormSectionConfig }) {
  const { form, waiting, zoneCode } = useFormByKey(config.formKey);
  if (!form && !waiting) return null;
  const { eyebrow, heading, body } = config;
  return (
    <section aria-busy={waiting || undefined} className="bg-section-soft px-4 py-14 md:px-8 md:py-20">
      <div className="mx-auto grid max-w-190 gap-8">
        {eyebrow || heading || body ? (
          <header className="grid gap-3 text-center">
            {eyebrow ? <p className="m-0 text-caption"><ContentText>{eyebrow}</ContentText></p> : null}
            {heading ? <h2 className="m-0 text-balance"><ContentText>{heading}</ContentText></h2> : null}
            {body ? <p className="m-0 text-body whitespace-pre-line"><ContentText>{body}</ContentText></p> : null}
          </header>
        ) : null}
        {form ? <FormCard among form={form} zoneCode={zoneCode} name={heading ?? undefined} /> : <div className="h-120" />}
      </div>
    </section>
  );
}
