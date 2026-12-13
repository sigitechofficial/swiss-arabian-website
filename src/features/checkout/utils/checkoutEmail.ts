/**
 * Which email the checkout's contact field holds (D98), one rule: what the shopper typed here
 * always stays; otherwise a signed-in shopper's account email, else (a guest) the email this bag's
 * earlier checkout saved. Before this a shopper who signed in at checkout kept the email an earlier
 * guest checkout had saved, not their account's.
 */
export function checkoutContactEmail(input: {
  current: string;
  typed: boolean;
  /** The signed-in shopper's account email; null for a guest. */
  accountEmail: string | null;
  /** The email saved with this bag's earlier checkout, if any. */
  savedEmail?: string | null;
}): string {
  if (input.typed) return input.current;
  const account = input.accountEmail?.includes("@") ? input.accountEmail.trim() : "";
  if (account) return account;
  if (input.accountEmail == null && input.savedEmail?.trim()) return input.savedEmail.trim();
  return input.current;
}
