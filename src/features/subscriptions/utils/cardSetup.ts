import type { MessageKey } from "@/lib/i18n/messages";
import type { SetupSessionBody } from "../api/paymentInstrument.api";
import type { CustomerPaymentStep } from "../api/subscription.api";

export type CardSetupPhase =
  | "validation_error"
  | "declined"
  | "authentication_required"
  | "processing"
  | "webhook_pending";

export function buildSetupSessionBody(input: {
  zoneCode: string;
  consentTextVersion: string;
  /** Hash of the card authorisation exactly as shown. */
  consentTextHash: string;
  recurringUseAccepted: boolean;
}): SetupSessionBody | null {
  const zoneCode = input.zoneCode.trim();
  const consentTextVersion = input.consentTextVersion.trim();
  const consentTextHash = input.consentTextHash.trim();
  if (input.recurringUseAccepted !== true || !zoneCode || !consentTextVersion || !consentTextHash) return null;
  return { zoneCode, recurringUseAccepted: true, consentTextVersion, consentTextHash };
}

/**
 * Payment providers whose card form this website has (Stripe Elements). The
 * backend picks the market's subscription provider; any other provider gets a
 * clear "payment method not available" state, never a broken form.
 */
const CARD_FORM_PROVIDERS = new Set(["stripe"]);

export function websiteSupportsProvider(providerCode: string | null | undefined): boolean {
  return CARD_FORM_PROVIDERS.has(providerCode?.trim().toLowerCase() ?? "");
}

/** True when the gateway takes the step on its own page (D170): the shopper is sent there and back. */
export function usesGatewayPage(input: { customerPaymentStep?: CustomerPaymentStep | null } | null | undefined): boolean {
  return input?.customerPaymentStep === "REDIRECT";
}

/** True when the provider confirms on the server: no card form is shown (e.g. test payment). */
export function needsNoCardForm(input: { customerPaymentStep?: CustomerPaymentStep | null } | null | undefined): boolean {
  return input?.customerPaymentStep === "NONE";
}

/**
 * Whether this website can take the payment: the provider needs no card form, takes it on its own
 * page (any gateway, D170), or is one whose card form the website has.
 */
export function websiteCanCollectPayment(
  input: { providerCode: string | null | undefined; customerPaymentStep?: CustomerPaymentStep | null } | null | undefined,
): boolean {
  if (!input) return false;
  return needsNoCardForm(input) || usesGatewayPage(input) || websiteSupportsProvider(input.providerCode);
}

/**
 * The publishable key the backend returned for the market's payment account,
 * used as given (test or live is the account's mode, never decided here).
 */
export function publishableKeyOf(key: string | null | undefined): string | null {
  const value = key?.trim() ?? "";
  return value || null;
}

export function classifySetupConfirmation(result: {
  error?: { type?: string; code?: string } | null;
  setupIntent?: { status?: string } | null;
}): CardSetupPhase {
  const code = result.error?.code ?? "";
  if (
    code === "setup_intent_authentication_failure" ||
    code === "payment_intent_authentication_failure" ||
    result.setupIntent?.status === "requires_action"
  ) {
    return "authentication_required";
  }
  if (result.error?.type === "validation_error") return "validation_error";
  if (result.error) return "declined";
  if (result.setupIntent?.status === "processing") return "processing";
  if (result.setupIntent?.status === "succeeded") return "webhook_pending";
  return "declined";
}

/** Message keys for each card setup outcome (`t(CARD_SETUP_COPY[phase])`). */
export const CARD_SETUP_COPY: Record<CardSetupPhase | "unavailable", MessageKey> = {
  validation_error: "subs.cardSetup.validationError",
  declined: "subs.cardSetup.declined",
  authentication_required: "subs.cardSetup.authenticationRequired",
  processing: "subs.cardSetup.processing",
  webhook_pending: "subs.cardSetup.webhookPending",
  unavailable: "subs.cardSetup.unavailable",
};
