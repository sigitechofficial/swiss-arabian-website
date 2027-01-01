export type FormSectionConfig = { formKey: string; eyebrow?: string | null; heading?: string | null; body?: string | null };

/** A section's stored settings, or null when it names no form. */
export function formSectionConfig(data: Record<string, unknown>): FormSectionConfig | null {
  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);
  const formKey = text(data.formKey);
  return formKey ? { formKey, eyebrow: text(data.eyebrow), heading: text(data.heading), body: text(data.body) } : null;
}
