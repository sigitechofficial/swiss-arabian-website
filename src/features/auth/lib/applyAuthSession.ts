import { clearDeviceOrderData } from "@/features/checkout/utils/checkoutSession";
import { refreshCustomerScopedCaches } from "@/lib/auth/sessionCache";
import { setSignedIn } from "@/lib/auth/token";
import { toast } from "@/components/ui/Toaster";
import { pageTranslator } from "@/lib/i18n/pageTranslator";
import { insiderIdentify } from "@/lib/insider";
import { useAuthStore, type StoreUser } from "@/stores/useAuthStore";
import { useUiStore } from "@/stores/useUiStore";
import type { AuthResult, CustomerProfileView } from "../types/auth";

function stitchInsiderSession(customer: CustomerProfileView): void {
  const saved = useUiStore.getState();
  insiderIdentify({
    uuid: customer.id,
    email: customer.email,
    phone: customer.phoneE164,
    firstName: customer.firstName,
    lastName: customer.lastName,
    zoneCode: saved.catalogContext?.zoneCode || saved.selectedMarketId || "",
  });
}

export function mapCustomerToStoreUser(
  customer: CustomerProfileView,
): StoreUser {
  return {
    id: customer.id,
    email: customer.email ?? customer.phoneE164 ?? "",
    firstName: customer.firstName ?? undefined,
    lastName: customer.lastName ?? undefined,
    fullName: customer.fullName ?? undefined,
    phoneE164: customer.phoneE164 ?? undefined,
    zoneId: customer.zoneId ?? undefined,
    isEmailVerified: customer.isEmailVerified,
    ...(customer.dateOfBirth !== undefined ? { dateOfBirth: customer.dateOfBirth } : {}),
  };
}

export function applyAuthResult(result: AuthResult): StoreUser {
  // The refresh token never reaches the page: the website keeps it in an httpOnly cookie.
  setSignedIn(result.token.accessToken);
  // A guest's checkout and order keys on this device do not carry into the account (D148): a
  // guest checkout session is not the account's (it answered 403), and guest proofs are not theirs.
  clearDeviceOrderData();
  const user = mapCustomerToStoreUser(result.customer);
  useAuthStore.getState().setUser(user);
  useAuthStore.getState().setBootstrapped(true);
  stitchInsiderSession(result.customer);
  refreshCustomerScopedCaches();
  // The guest bag was added to the account's bag: say so, never silently (D99).
  const merged = result.bag?.mergedLines ?? 0;
  if (merged > 0) toast(pageTranslator()("auth.bagMerged", { count: merged }), "info");
  return user;
}

export function applyCustomerProfile(customer: CustomerProfileView): StoreUser {
  const user = mapCustomerToStoreUser(customer);
  useAuthStore.getState().setUser(user);
  stitchInsiderSession(customer);
  return user;
}
