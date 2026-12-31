export type ApiErrorBody = {
  code?: string;
  message?: string;
  details?: unknown;
  context?: Record<string, unknown>;
};

/**
 * Failures the shop itself reports (no answer from the server to show): worded
 * in the shop's message files, like the server's codes it words itself.
 */
export const CLIENT_ERROR_CODES = {
  /** The server could not be reached (offline, timeout, 5xx on refresh). */
  unreachable: "SHOP_UNREACHABLE",
  /** The session ended and could not be renewed: sign in again. */
  sessionEnded: "SESSION_EXPIRED",
  /** The server answered with something that is not the API envelope. */
  unexpectedResponse: "UNEXPECTED_RESPONSE",
} as const;

export class ApiClientError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  context?: Record<string, unknown>;
  requestId?: string;
  /** The response's `data` on a failure: the facts behind it (e.g. how many are in stock). */
  data?: unknown;
  /** Per field of the request, why it was refused: `code` is the rule ("whitelistValidation": a field this server does not know). */
  fields?: Array<{ field: string; code: string }>;
  /**
   * The server's sentence for the shopper (already in the page's language),
   * only when the answer was the API's error envelope. Never raw response text.
   */
  serverMessage?: string;

  constructor(
    status: number,
    body?: ApiErrorBody | string,
    requestId?: string,
    data?: unknown,
    fields?: unknown,
  ) {
    const message =
      typeof body === "string"
        ? body
        : body?.message || `Request failed with status ${status}`;
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.requestId = requestId;
    this.data = data ?? undefined;
    if (Array.isArray(fields))
      this.fields = fields.flatMap((f: { field?: unknown; code?: unknown } | null) =>
        typeof f?.field === "string" && typeof f.code === "string" ? [{ field: f.field, code: f.code }] : [],
      );
    if (typeof body === "object" && body) {
      this.code = body.code;
      this.details = body.details;
      this.context = body.context;
      const said = body.message?.trim();
      if (said) this.serverMessage = said;
    }
  }
}

/**
 * The server answered that there is nothing under this address (404, or a key an older server does
 * not know). Anything else is a failed read: a page that is stored must fail on it, so its last
 * good copy stays, instead of being stored empty or as "not found".
 */
export function isNothingThere(error: unknown): boolean {
  return error instanceof ApiClientError && (error.status === 404 || error.status === 400);
}

/**
 * The request was cancelled on purpose (its AbortSignal fired: Stop, closing the chat, leaving the
 * page). Not a failure: nothing to show the shopper.
 */
export function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

/** An older server that refuses a request only because it does not know this field yet: nothing was done with it. */
export function refusesUnknownField(error: unknown, field: string): boolean {
  return (
    error instanceof ApiClientError &&
    error.status === 400 &&
    error.fields?.length === 1 &&
    error.fields[0].field === field &&
    error.fields[0].code === "whitelistValidation"
  );
}
