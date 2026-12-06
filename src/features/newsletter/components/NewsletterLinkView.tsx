"use client";

import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  useNewsletterLink,
  type NewsletterLinkKind,
} from "../hooks/useNewsletterLink";
import { newsletterLinkCopy } from "../newsletterLinkCopy";

/** Swiss Arabian's newsletter confirm / unsubscribe page (logic: useNewsletterLink, every brand). */
export function NewsletterLinkView({ kind }: { kind: NewsletterLinkKind }) {
  const copy = useShopCopy();
  const { status, act } = useNewsletterLink(kind);
  const words = newsletterLinkCopy(kind, status);

  return (
    <main className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-light">{copy(words.title)}</h1>
      {words.result ? (
        <p role={status === "done" ? "status" : "alert"}>
          {copy(words.result)}
        </p>
      ) : (
        <p>{copy(words.body)}</p>
      )}
      {words.showAction ? (
        <button
          type="button"
          onClick={() => void act()}
          disabled={status === "working"}
          className="rounded-full bg-black px-6 py-3 text-sm uppercase tracking-wider text-white disabled:opacity-60"
        >
          {copy(words.action)}
        </button>
      ) : null}
      <LocaleLink href="/" className="text-sm underline">
        {copy("unsubscribeBack")}
      </LocaleLink>
    </main>
  );
}
