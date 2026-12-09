import { refreshCustomerScopedCaches } from "@/lib/auth/sessionCache";
import { setSignedIn } from "@/lib/auth/token";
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
  const user = mapCustomerToStoreUser(result.customer);
  useAuthStore.getState().setUser(user);
  useAuthStore.getState().setBootstrapped(true);
  stitchInsiderSession(result.customer);
  refreshCustomerScopedCaches();
  return user;
}

export function applyCustomerProfile(customer: CustomerProfileView): StoreUser {
  const user = mapCustomerToStoreUser(customer);
  useAuthStore.getState().setUser(user);
  stitchInsiderSession(customer);
  return user;
}
