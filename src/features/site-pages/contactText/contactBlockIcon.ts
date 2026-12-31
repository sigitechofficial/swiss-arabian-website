import { Headset, MapPin, MessageCircle, type LucideIcon } from "lucide-react";

/**
 * The line icon a part of a contact page's text gets, from what it holds, in any language: a way to
 * reach the shop (an email, phone or WhatsApp link), else an address (it has numbers), else plain words.
 * It replaces the imported pages' clip-art pictures (owner 2027-01-01).
 */
export function contactBlockIcon(html: string): LucideIcon {
  if (/href="(?:mailto:|tel:|https?:\/\/(?:wa\.me|api\.whatsapp))/i.test(html)) return Headset;
  if (/\d/.test(html.replace(/<[^>]+>/g, ""))) return MapPin;
  return MessageCircle;
}
