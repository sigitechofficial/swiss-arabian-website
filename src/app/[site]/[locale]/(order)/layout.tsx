import { StorefrontShell } from "@brand-ui";

/** The order confirmation: the full shop header again, so the customer can carry on shopping. */
export default function OrderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StorefrontShell>{children}</StorefrontShell>;
}
