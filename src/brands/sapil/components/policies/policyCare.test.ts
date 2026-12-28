import { beforeEach, expect, it, vi } from "vitest";
import type { SapilTranslator } from "../../i18n/SapilCopy";
import { policyCare } from "./policyCare";

const fetchSupportContact = vi.hoisted(() => vi.fn());
vi.mock("@/features/support/api/supportContact.service", () => ({ fetchSupportContact }));
const t = ((key: string) => key) as unknown as SapilTranslator;
const nothing = { phone: null, phoneUrl: null, whatsapp: null, whatsappUrl: null, email: null, emailUrl: null, hours: null, address: null };
beforeEach(() => {
  fetchSupportContact.mockReset();
});

it("nothing in Store details: the page reads as before", async () => {
  const design = {
    phone: "+971 54 583 4326",
    phoneUrl: "tel:+971545834326",
    emailUrl: "mailto:customerservice@sapguae.com",
    hours: "policies.helpHours",
  };
  fetchSupportContact.mockResolvedValue(null);
  expect(await policyCare("URD1", "en", t)).toEqual(design);
  fetchSupportContact.mockRejectedValue(new Error("down"));
  expect(await policyCare("URD1", "en", t)).toEqual(design);
  expect(await policyCare(null, "en", t)).toEqual(design);
});

it("follows Store details, line by line", async () => {
  fetchSupportContact.mockResolvedValue({ ...nothing, phone: "+971 4 000 0000", phoneUrl: "tel:+97140000000", hours: "9 to 6" });
  expect(await policyCare("URD1", "en", t)).toEqual({
    phone: "+971 4 000 0000",
    phoneUrl: "tel:+97140000000",
    emailUrl: "mailto:customerservice@sapguae.com",
    hours: "9 to 6",
  });
});
