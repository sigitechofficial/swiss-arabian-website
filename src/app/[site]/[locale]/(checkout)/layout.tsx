import { StorefrontShell } from "@brand-ui";

/** Checkout steps and payment returns: the checkout's own header, no shop menu (C115). */
export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StorefrontShell chrome="checkout">{children}</StorefrontShell>;
}
