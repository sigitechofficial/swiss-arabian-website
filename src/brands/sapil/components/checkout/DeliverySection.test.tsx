import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CheckoutFields } from "@/features/checkout/types/checkout";
import { checkoutFieldRules } from "@/features/checkout/utils/checkoutFields";
import { loadSapilMessages } from "../../i18n/load";
import { SapilCopyProvider } from "../../i18n/SapilCopy";
import { DeliverySection } from "./CheckoutSections";

vi.mock("@/lib/google/PlacesAddressInput", () => ({ PlacesAddressInput: () => null }));
vi.mock("@/features/checkout/hooks/useCheckoutSignIn", () => ({ useCheckoutSignIn: () => ({ show: false, href: "" }) }));
vi.mock("../commerce/SapilPhoneField", () => ({ SapilPhoneField: () => null }));

async function section(fields: CheckoutFields | null, more: Partial<React.ComponentProps<typeof DeliverySection>> = {}) {
  const messages = await loadSapilMessages("en");
  const rules = checkoutFieldRules(fields, { countryCode: "SA", severalCountries: false });
  return render(
    <SapilCopyProvider messages={messages}>
      <DeliverySection
        email=""
        onEmail={vi.fn()}
        address={{ fullName: "", phone: "", address1: "", city: "", emirate: "" }}
        onField={vi.fn()}
        onPlace={vi.fn()}
        errors={{}}
        rules={rules}
        emailRequired={rules.emailRequired}
        cityNeeded
        savedAddressLacks={[]}
        marketingBoxes={[]}
        marketing={[]}
        onMarketing={vi.fn()}
        regionLabel="Region"
        regionPlaceholder="Choose"
        regions={[]}
        countryCode="SA"
        {...more}
      />
    </SapilCopyProvider>,
  );
}
const field = (container: HTMLElement, name: string) => container.querySelector<HTMLInputElement>(`input[name="${name}"]`);

describe("Sapil delivery fields set in the admin", () => {
  it("is the usual form when nothing is set", async () => {
    const { container } = await section(null);
    expect(field(container, "email")?.required).toBe(true);
    expect(field(container, "delCompany")).toBeNull();
    expect(field(container, "delAddr2")?.required).toBe(false);
    expect(field(container, "delPostal")?.required).toBe(false);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("asks for what the market requires and lets the email out", async () => {
    const { container } = await section({ email: "OPTIONAL", company: "REQUIRED", addressLine2: "HIDDEN", postalCode: "REQUIRED" });
    expect(field(container, "email")?.required).toBe(false);
    expect(field(container, "delCompany")?.required).toBe(true);
    expect(field(container, "delAddr2")).toBeNull();
    expect(field(container, "delPostal")?.required).toBe(true);
  });

  it("asks under a chosen saved address only for the required field it lacks", async () => {
    const { container } = await section(
      { email: "REQUIRED", company: "REQUIRED", addressLine2: "OPTIONAL", postalCode: "AUTOMATIC" },
      { savedAddress: <p>Saved</p>, savedAddressLacks: ["company"] },
    );
    expect(field(container, "delCompany")).not.toBeNull();
    expect(field(container, "delAddr2")).toBeNull();
  });

  it("shows the marketing box unticked and passes the tick on", async () => {
    const onMarketing = vi.fn();
    await section(null, { marketingBoxes: [{ channel: "EMAIL", text: "Email me news" }], onMarketing });
    const box = screen.getByRole("checkbox", { name: "Email me news" });
    expect(box).not.toBeChecked();
    fireEvent.click(box);
    expect(onMarketing).toHaveBeenCalledWith("EMAIL", true);
  });
});
