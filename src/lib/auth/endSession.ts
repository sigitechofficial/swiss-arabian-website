import { clearTokens } from "./token";
import { queryClient } from "@/lib/api/queryClient";
import { insiderLogout } from "@/lib/insider";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCartStore } from "@/stores/useCartStore";
import { clearCartId } from "@/features/cart/utils/guestToken";
import { clearNewAccount } from "@/features/auth/utils/newAccountGreeting";
import { clearDeviceOrderData } from "@/features/checkout/utils/checkoutSession";

/**
 * Clear tokens, Zustand auth, React Query cache, and local cart on logout. `signedOut`: the shopper
 * chose to sign out (their caller takes them on); otherwise the session ended (expired, refused)
 * and a signed-in page sends them to sign in.
 */
export function endSession(options?: { signedOut?: boolean }): void {
  insiderLogout();
  clearTokens();
  useAuthStore.getState().reset({ signedOut: options?.signedOut });
  queryClient.clear();
  useCartStore.getState().clear();
  useCartStore.getState().setCartId(null);
  clearCartId();
  clearNewAccount();
  // The checkout, payment return and guest order proofs on this device are not the next person's (D148).
  clearDeviceOrderData();
}
