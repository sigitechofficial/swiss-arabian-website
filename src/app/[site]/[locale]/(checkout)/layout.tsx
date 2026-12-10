import { CheckoutShell } from "@brand-ui";

/** Checkout pages: the brand's checkout frame, no shop menu or search (C115, UAE-G854). */
export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CheckoutShell>{children}</CheckoutShell>;
}
