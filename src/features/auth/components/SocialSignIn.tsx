"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { BusyRing, BusyStatus } from "@/components/ui/BusyContent";
import { toastFailure } from "@/components/ui/Toaster";
import { getUserFacingErrorMessage } from "@/lib/api/userFacingErrors";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSiteIntegrations } from "@/lib/site/SiteIntegrationsProvider";
import type { AuthFeedback } from "../hooks/useAuthForms";
import { useSocialSignIn } from "../hooks/useSocialSignIn";
import {
  drawProviderButton,
  isInsideAnotherApp,
  PROVIDER_NAME,
  type DrawnButton,
  type SocialAnswer,
  type SocialProvider,
} from "../lib/socialProviders";

/** How a brand draws what is around the buttons. The buttons themselves are Google's and Apple's own. */
export type SocialSignInLook = {
  line: string;
  or: string;
  note: string;
  retry: string;
  error: string;
};

const SWISS_ARABIAN_LOOK: SocialSignInLook = {
  line: "bg-sa-border",
  or: "text-caption font-normal uppercase tracking-[0.08em] text-sa-muted",
  note: "text-caption text-sa-secondary",
  retry: "cursor-pointer font-medium text-terra underline underline-offset-2",
  error: "text-caption leading-normal text-[var(--sa-action-danger)]",
};

const noSubscribe = () => () => undefined;

/**
 * "Continue with Google" and "Continue with Apple" above a sign-in or sign-up form, with the "or" line
 * under them. Each is there only when its account is switched on for the market (admin integrations);
 * with both off nothing is drawn at all. A brand with its own message line passes `feedback`; without
 * it a failure is a line under the buttons, with the pop-up note.
 */
export function SocialSignIn({ feedback, look = SWISS_ARABIAN_LOOK }: { feedback?: AuthFeedback; look?: SocialSignInLook }) {
  const t = useShopCopy();
  const { signIn } = useSiteIntegrations();
  const insideAnotherApp = useSyncExternalStore(noSubscribe, () => isInsideAnotherApp(), () => false);
  const google = insideAnotherApp ? null : signIn.google;
  const { apple } = signIn;
  const shown = Boolean(google || apple);
  const [problem, setProblem] = useState<string | null>(null);
  const social = useSocialSignIn(
    shown,
    feedback ?? {
      onError: (error) => {
        const message = getUserFacingErrorMessage(error);
        setProblem(message);
        toastFailure(message, { inline: true });
      },
    },
  );
  if (!shown) return null;

  function button(provider: SocialProvider, clientId: string) {
    return (
      <ProviderButton
        provider={provider}
        clientId={clientId}
        nonce={social.nonce}
        nonceFailed={social.nonceFailed}
        renewNonce={social.renewNonce}
        look={look}
        onAnswer={(answer) => {
          setProblem(null);
          void social.onAnswer(provider, answer);
        }}
      />
    );
  }

  return (
    <div className="w-full">
      <div className="relative" aria-busy={social.busy || undefined}>
        {/* While the server signs the customer in, neither button can be used again. */}
        <div className={`flex flex-col gap-3 transition-opacity ${social.busy ? "opacity-40" : ""}`} inert={social.busy}>
          {google ? button("google", google.clientId) : null}
          {apple ? button("apple", apple.clientId) : null}
        </div>
        {social.busy ? (
          <span className={`absolute inset-0 flex items-center justify-center gap-1 ${look.note}`} aria-hidden="true">
            <BusyRing />
            {t("auth.signingIn")}
          </span>
        ) : null}
        <BusyStatus busy={social.busy} status={t("auth.signingIn")} />
      </div>
      {problem ? (
        <p role="alert" className={`mt-3 text-center ${look.error}`}>
          {problem}
        </p>
      ) : null}
      <div className="flex w-full items-center gap-3 py-5">
        <span className={`h-px flex-1 ${look.line}`} aria-hidden="true" />
        <span className={look.or}>{t("auth.or")}</span>
        <span className={`h-px flex-1 ${look.line}`} aria-hidden="true" />
      </div>
    </div>
  );
}

function ProviderButton({
  provider,
  clientId,
  nonce,
  nonceFailed,
  renewNonce,
  look,
  onAnswer,
}: {
  provider: SocialProvider;
  clientId: string;
  nonce: string | null;
  nonceFailed: boolean;
  renewNonce: () => void;
  look: SocialSignInLook;
  onAnswer: (answer: SocialAnswer) => void;
}) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const host = useRef<HTMLDivElement>(null);
  const [drawing, setDrawing] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const answered = useEffectEvent(onAnswer);

  useEffect(() => {
    const element = host.current;
    if (!nonce || !element) return;
    let live = true;
    let drawn: DrawnButton | null = null;
    drawProviderButton[provider]({
      host: element,
      clientId,
      nonce,
      locale,
      onAnswer: (answer) => {
        if (live) answered(answer);
      },
    }).then(
      (button) => {
        if (!live) return button.remove();
        drawn = button;
        setDrawing("ready");
      },
      () => live && setDrawing("failed"),
    );
    return () => {
      live = false;
      drawn?.remove();
    };
  }, [provider, clientId, nonce, locale, attempt]);

  const failed = nonceFailed || drawing === "failed";
  return (
    <div className="relative min-h-10">
      {/* The provider's own button goes in here; React never writes inside it. */}
      <div ref={host} hidden={failed} className="min-h-10 w-full" />
      {failed ? (
        <p role="status" className={`flex min-h-10 flex-wrap items-center justify-center gap-x-2 text-center ${look.note}`}>
          {t("auth.social.loadFailed", { provider: PROVIDER_NAME[provider] })}
          <button
            type="button"
            className={look.retry}
            onClick={() => {
              if (nonceFailed) return renewNonce();
              setDrawing("loading");
              setAttempt((value) => value + 1);
            }}
          >
            {t("tryAgain")}
          </button>
        </p>
      ) : drawing === "loading" ? (
        <span className="loading-shape pointer-events-none absolute inset-y-0 inset-x-0 mx-auto h-10 max-w-[375px] rounded-full" aria-hidden="true" />
      ) : null}
    </div>
  );
}
