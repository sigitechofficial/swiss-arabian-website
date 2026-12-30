import { apiDelete, apiGet, apiPost, apiPostStream, apiPut } from "@/lib/api/apiClient";
import { ApiClientError } from "@/lib/api/apiError";
import { guestHeaders, rememberGuestId } from "./assistantGuest";
import type { AssistantChatResponse, AssistantFlowAction, AssistantFlowView, AssistantHistory } from "../types";

export type AssistantSendInput = {
  message: string;
  zoneCode: string;
  locale: string;
  /** Ids of the products shown last, so "the first one" and "it" can be understood. Checked server-side. */
  recentProductIds?: string[];
  /** The product page the shopper is on, so "this one" means that product. Checked server-side. */
  pageProductSlug?: string;
  /**
   * The message is the label of one of the chat's own buttons (a suggestion, quick reply or category
   * tile), not typed text: the server reads it without the AI reading step, so it answers faster.
   */
  tapped?: boolean;
  /**
   * Called with the products and our own wording as soon as they are ready, when the answer is then
   * reworded; the final answer (the promise) replaces it. Not sent to the server.
   */
  onDraft?: (draft: AssistantChatResponse) => void;
  /**
   * Called with each checked sentence of the new wording as it is written, after the draft; append them.
   * The final answer replaces them. Not sent to the server.
   */
  onText?: (sentence: string) => void;
  /**
   * The sentences received so far for this answer are withdrawn (the draft stays): forget them; more
   * sentences or the final answer follow. Not sent to the server.
   */
  onReset?: () => void;
  /**
   * Cancels the request (Stop, closing the chat). The promise then rejects with an AbortError
   * (`isAbortError`), which is not a failure to show. Not sent to the server.
   */
  signal?: AbortSignal;
};

export type AssistantHandoffInput = {
  zoneCode: string;
  locale: string;
  note?: string;
  /** Guests only. */
  name?: string;
  email?: string;
  phone?: string;
  /** Guests only: their on-screen chat (a signed-in customer's saved chat is used instead). */
  transcript?: Array<{ role: "user" | "assistant"; text: string }>;
};

/**
 * Whether the assistant is switched on for this brand and market (admin: Settings → Shopping
 * assistant). `null` when it could not be asked (the server is busy or away): not a "no", ask again.
 */
export async function fetchAssistantEnabled(zoneCode: string): Promise<boolean | null> {
  try {
    const params = new URLSearchParams({ zoneCode });
    const data = await apiGet<{ enabled?: boolean }>(`/storefront/assistant/status?${params}`);
    return data.enabled === true;
  } catch {
    return null;
  }
}

/**
 * Sends one message. The brand comes from the storefront host and the customer from the login
 * token the API client attaches; neither is sent in the body. A guest is known by a random chat key
 * kept in this browser (header), so their chat is saved for a limited time.
 */
export async function sendAssistantMessage(input: AssistantSendInput): Promise<AssistantChatResponse> {
  const result = await apiPost<AssistantChatResponse>(
    "/storefront/assistant/chat",
    {
      message: input.message,
      zoneCode: input.zoneCode,
      locale: input.locale,
      ...(input.recentProductIds?.length ? { recentProductIds: input.recentProductIds } : {}),
      ...(input.pageProductSlug ? { pageProductSlug: input.pageProductSlug } : {}),
      ...(input.tapped ? { tapped: true } : {}),
    },
    { headers: guestHeaders(), signal: input.signal },
  );
  rememberGuestId(result.guestId);
  return result;
}

/**
 * Sends one message and reads the answer as it comes (POST chat/stream): the products first, then the
 * wording sentence by sentence, then the final answer. Same answer, same checks as `sendAssistantMessage`.
 * Keep-alive comments are skipped; `reset` withdraws the sentences so far (onReset).
 */
export async function sendAssistantMessageStreamed(input: AssistantSendInput): Promise<AssistantChatResponse> {
  let final: AssistantChatResponse | null = null;
  let failure: ApiClientError | null = null;
  await apiPostStream(
    "/storefront/assistant/chat/stream",
    {
      message: input.message,
      zoneCode: input.zoneCode,
      locale: input.locale,
      ...(input.recentProductIds?.length ? { recentProductIds: input.recentProductIds } : {}),
      ...(input.pageProductSlug ? { pageProductSlug: input.pageProductSlug } : {}),
      ...(input.tapped ? { tapped: true } : {}),
    },
    (event, data) => {
      if (event === "draft") input.onDraft?.(data as AssistantChatResponse);
      else if (event === "text") {
        const sentence = (data as { text?: unknown }).text;
        if (typeof sentence === "string") input.onText?.(sentence);
      } else if (event === "reset") input.onReset?.();
      else if (event === "final") final = data as AssistantChatResponse;
      else if (event === "error") {
        const problem = data as { statusCode?: number; code?: string; message?: string };
        failure = new ApiClientError(problem.statusCode ?? 500, {
          code: problem.code ?? "ASSISTANT_FAILED",
          message: problem.message ?? "",
        });
      }
    },
    { headers: guestHeaders(), signal: input.signal },
  );
  if (failure) throw failure;
  if (!final) throw new ApiClientError(502, { code: "ASSISTANT_NO_ANSWER", message: "" });
  const result: AssistantChatResponse = final;
  rememberGuestId(result.guestId);
  return result;
}

export type AssistantMemoryConsent = "GIVEN" | "DECLINED" | "NOT_ASKED";

/**
 * Whether the chat may remember a signed-in customer's taste (notes, who for, budget; never their
 * messages or orders), their answer, and "forget".
 */
export type AssistantMemoryApi = {
  status: () => Promise<AssistantMemoryConsent>;
  set: (consent: boolean) => Promise<AssistantMemoryConsent>;
  forget: () => Promise<void>;
};

export const assistantMemoryApi: AssistantMemoryApi = {
  status: async () => (await apiGet<{ consent: AssistantMemoryConsent }>("/storefront/assistant/memory")).consent,
  set: async (consent) =>
    (await apiPut<{ consent: AssistantMemoryConsent }>("/storefront/assistant/memory", { consent })).consent,
  forget: async () => {
    await apiDelete("/storefront/assistant/memory");
  },
};

/** Sends the chat to customer care as a support ticket. */
export async function sendAssistantHandoff(input: AssistantHandoffInput): Promise<{ ticketNumber: string }> {
  return apiPost<{ ticketNumber: string }>("/storefront/assistant/handoff", input, { headers: guestHeaders() });
}

/** The earlier chat of the signed-in customer, or of this browser's guest chat key. */
export async function fetchAssistantHistory(zoneCode: string, locale?: string): Promise<AssistantHistory> {
  const params = new URLSearchParams({ zoneCode, ...(locale ? { locale } : {}) });
  return apiGet<AssistantHistory>(`/storefront/assistant/history?${params}`, { headers: guestHeaders() });
}

/** Clears the saved chat (the customer's, or this browser's guest chat). */
export async function clearAssistantHistory(zoneCode: string): Promise<void> {
  const params = new URLSearchParams({ zoneCode });
  await apiDelete(`/storefront/assistant/history?${params}`, { headers: guestHeaders() });
}

/**
 * A return the signed-in customer works through in the chat. The server holds the whole flow: only its
 * id travels, and every choice is checked there against what it offered.
 */
export type AssistantReturnFlowApi = {
  start: (scope: AssistantFlowScope, kind?: "RETURN" | "EXCHANGE", orderId?: string) => Promise<AssistantFlowView>;
  active: (scope: AssistantFlowScope) => Promise<AssistantFlowView | null>;
  step: (scope: AssistantFlowScope, flowId: string, action: AssistantFlowAction) => Promise<AssistantFlowView>;
  confirm: (scope: AssistantFlowScope, flowId: string, reviewToken: string) => Promise<AssistantFlowView>;
  cancel: (scope: AssistantFlowScope, flowId: string) => Promise<AssistantFlowView>;
};

/**
 * A guest also sends the code from their confirmation email with every request (never stored by the
 * server), and their order number when they start.
 */
export type AssistantFlowScope = { zoneCode: string; locale: string; code?: string; orderNumber?: string };

const FLOW = "/storefront/assistant/after-sales";

export const assistantReturnFlowApi: AssistantReturnFlowApi = {
  start: async (scope, kind = "RETURN", orderId) => {
    const view = await apiPost<AssistantFlowView & { guestId?: string }>(
      `${FLOW}/start`,
      { ...scope, kind, ...(orderId ? { orderId } : {}) },
      { headers: guestHeaders() },
    );
    rememberGuestId(view.guestId);
    return view;
  },
  active: async (scope) => {
    const params = new URLSearchParams({ zoneCode: scope.zoneCode, locale: scope.locale });
    const data = await apiGet<{ flow: AssistantFlowView | null }>(`${FLOW}/active?${params}`, { headers: guestHeaders() });
    return data.flow;
  },
  step: (scope, flowId, action) =>
    apiPost<AssistantFlowView>(`${FLOW}/${flowId}/step`, { ...scope, ...action }, { headers: guestHeaders() }),
  confirm: (scope, flowId, reviewToken) =>
    apiPost<AssistantFlowView>(`${FLOW}/${flowId}/confirm`, { ...scope, reviewToken }, { headers: guestHeaders() }),
  cancel: (scope, flowId) => apiPost<AssistantFlowView>(`${FLOW}/${flowId}/cancel`, scope, { headers: guestHeaders() }),
};
