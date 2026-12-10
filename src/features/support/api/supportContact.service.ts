import { apiGet } from "@/lib/api/apiClient";

/**
 * A market's customer-care channels (UAE-G832), from the backend's market settings (admin
 * Settings → Shopping assistant → customer care; Settings → Customer emails fills a missing email
 * or WhatsApp link). Values are shown exactly as entered; the *Url fields are ready-made links.
 */
export type SupportContact = {
  phone: string | null;
  phoneUrl: string | null;
  whatsapp: string | null;
  whatsappUrl: string | null;
  email: string | null;
  emailUrl: string | null;
  hours: string | null;
  address: string | null;
};

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** Only https WhatsApp, tel: and mailto: links are kept (they come from admin-entered values). */
function link(value: unknown, scheme: RegExp): string | null {
  const url = text(value);
  return url && scheme.test(url) ? url : null;
}

export function readSupportContact(raw: unknown): SupportContact | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const contact: SupportContact = {
    phone: text(row.phone),
    phoneUrl: link(row.phoneUrl, /^tel:\+?\d{6,15}$/),
    whatsapp: text(row.whatsapp),
    whatsappUrl: link(row.whatsappUrl, /^https:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|(www\.)?whatsapp\.com)\//i),
    email: text(row.email),
    emailUrl: link(row.emailUrl, /^mailto:[^\s@]+@[^\s@]+$/),
    hours: text(row.hours),
    address: text(row.address),
  };
  return contact.phoneUrl || contact.whatsappUrl || contact.emailUrl ? contact : null;
}

/** GET /storefront/support-contact: the market's channels, or null when it has none set. */
export async function fetchSupportContact(zoneCode: string, locale: string): Promise<SupportContact | null> {
  const params = new URLSearchParams({ zoneCode, locale });
  const data = await apiGet<{ contact?: unknown }>(`/storefront/support-contact?${params.toString()}`, {
    skipAuth: true,
  });
  return readSupportContact(data?.contact);
}
