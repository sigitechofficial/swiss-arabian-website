import { CheckoutShell } from "@brand-ui";

/** Checkout pages: the brand's checkout frame (Swiss Arabian: no menu or search, UAE-G854). */
export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CheckoutShell>{children}</CheckoutShell>;
}
