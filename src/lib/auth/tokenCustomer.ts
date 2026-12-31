/**
 * Which customer an access token belongs to (its `sub`), read in the browser to tell whether two
 * tokens are the same shopper's. Not a check of the token: only the backend does that. A token that
 * cannot be read stands for itself, so it is never taken for another shopper's.
 */
export function tokenCustomer(token: string): string {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(payload)) as { sub?: unknown };
    return typeof claims.sub === "string" && claims.sub ? claims.sub : token;
  } catch {
    return token;
  }
}
