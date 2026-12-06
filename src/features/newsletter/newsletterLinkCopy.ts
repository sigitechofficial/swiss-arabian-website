import type {
  NewsletterLinkKind,
  NewsletterLinkStatus,
} from "./hooks/useNewsletterLink";

/** Shop-copy keys of the newsletter link pages, for every brand (UAE-G356). */
export function newsletterLinkCopy(
  kind: NewsletterLinkKind,
  status: NewsletterLinkStatus,
) {
  const confirm = kind === "confirm";
  return {
    title: confirm ? "newsletterConfirmTitle" : "newsletterUnsubscribeTitle",
    body: confirm ? "newsletterConfirmBody" : "newsletterUnsubscribeBody",
    action: confirm ? "newsletterConfirmAction" : "newsletterUnsubscribeAction",
    /** The sentence after the button was pressed (null while it can still be pressed). */
    result:
      status === "done"
        ? confirm
          ? "newsletterConfirmDone"
          : "newsletterUnsubscribeDone"
        : status === "expired"
          ? "newsletterConfirmExpired"
          : status === "failed"
            ? confirm
              ? "newsletterConfirmFailed"
              : "newsletterUnsubscribeFailed"
            : status === "error"
              ? "newsletterLinkError"
              : null,
    /** The button shows while it can be pressed, and again after an error on our side. */
    showAction: status === "idle" || status === "working" || status === "error",
  } as const;
}
