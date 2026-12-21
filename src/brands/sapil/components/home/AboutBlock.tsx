"use client";

import { ContentText } from "@/lib/i18n/ContentLanguage";
import { useId, useState } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { NEWSLETTER_FAILURE_COPY, useNewsletterSignup, type NewsletterOutcome } from "@/features/newsletter/hooks/useNewsletterSignup";
import { NewsletterResult } from "@/features/newsletter/components/NewsletterResult";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useSapilCopy } from "../../i18n/SapilCopy";
import { Button, Eyebrow, Wrap } from "../../ui";
import { SapilLink } from "../shared/SapilLink";
import type { BrandStory, Newsletter } from "./cmsSections";
import { HomeSection } from "./HomeParts";
import { BusyLabel } from "@/components/ui/BusyContent";

/** v9 "About" (BRAND_STORY): photograph, story, three facts, a call to action. */
export function AboutBlock({ story }: { story: BrandStory }) {
  const headingId = useId();
  return (
    <HomeSection id="about" band labelledBy={headingId}>
      <Wrap className="grid grid-cols-[minmax(0,6fr)_minmax(0,5fr)] gap-[72px] items-center max-900:grid-cols-1 max-900:gap-[40px]">
        {story.image ? (
          <div className="relative aspect-[5/6] rounded-[24px] overflow-hidden">
            <MediaImage src={story.image} alt={story.alt} fill sizes="(max-width: 900px) 100vw, 55vw" className="object-cover" />
          </div>
        ) : null}
        <div className={story.image ? undefined : "col-span-full max-w-[720px]"}>
          {story.eyebrow ? <Eyebrow><ContentText>{story.eyebrow}</ContentText></Eyebrow> : null}
          <p id={headingId} role="heading" aria-level={2} className="sapil-h text-[clamp(38px,4.4vw,60px)] mt-[14px] mb-[24px]">
            <ContentText>{story.heading}</ContentText>
          </p>
          {story.paragraphs.map((p, i) => (
            <p key={i} className="text-sapil-ink-2 text-[17px] mb-[16px] max-w-[52ch]">
              <ContentText>{p}</ContentText>
            </p>
          ))}
          {story.stats.length ? (
            <div className="grid grid-cols-3 gap-[24px] my-[36px] pt-[28px] border-t border-sapil-line">
              {story.stats.map((s) => (
                <div key={s.id}>
                  <b className="block font-sapil-serif font-[400] text-[40px] leading-[1] mb-[6px] max-900:text-[32px]">{s.value}</b>
                  <span className="text-[14px] text-sapil-muted"><ContentText>{s.label}</ContentText></span>
                </div>
              ))}
            </div>
          ) : null}
          {story.cta ? (
            <Button href={story.cta.href} LinkComponent={SapilLink}>
              <ContentText>{story.cta.label}</ContentText>
            </Button>
          ) : null}
        </div>
      </Wrap>
    </HomeSection>
  );
}

/** NEWSLETTER_SIGNUP on the home page (no v9 design: the footer's newsletter, centred). */
export function HomeNewsletter({ newsletter }: { newsletter: Newsletter }) {
  const t = useSapilCopy();
  const shop = useShopCopy();
  const id = useId();
  const consent = shop("newsletter.consent");
  const [result, setResult] = useState<{ outcome: NewsletterOutcome; email: string; round: number } | null>(null);
  const signup = useNewsletterSignup({
    source: "home",
    consentText: consent,
    // The result popup says what happened (owner, 2026-12-21), the form is ready again.
    onSuccess: (outcome, email) => {
      setResult((previous) => ({ outcome, email, round: (previous?.round ?? 0) + 1 }));
      signup.reset();
    },
  });
  const error = signup.invalid
    ? t("home.newsletterInvalid")
    : signup.failure
      ? shop(NEWSLETTER_FAILURE_COPY[signup.failure])
      : null;
  return (
    <HomeSection labelledBy={`${id}-h`}>
      <Wrap className="text-center max-w-[640px]">
        {newsletter.eyebrow ? <Eyebrow><ContentText>{newsletter.eyebrow}</ContentText></Eyebrow> : null}
        <p id={`${id}-h`} role="heading" aria-level={2} className="sapil-h text-[clamp(34px,4.2vw,56px)] mt-[14px] mb-[12px]">
          <ContentText>{newsletter.heading}</ContentText>
        </p>
        {newsletter.description ? <p className="text-sapil-ink-2 text-[17px] mb-[24px]">{newsletter.description}</p> : null}
        <NewsletterResult
          key={result?.round ?? 0}
          outcome={result?.outcome ?? null}
          email={result?.email ?? ""}
          failureText={signup.failure ? shop(NEWSLETTER_FAILURE_COPY[signup.failure]) : null}
        />
        <form noValidate onSubmit={signup.onSubmit} aria-busy={signup.busy || undefined} className="flex gap-[8px] max-w-[420px] mx-auto">
          <label className="sr-only" htmlFor={`${id}-email`}>
            {t("home.newsletterEmail")}
          </label>
          <input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            required
            value={signup.email}
            onChange={(e) => signup.setEmail(e.target.value)}
            aria-invalid={signup.invalid || undefined}
            aria-describedby={error ? `${id}-err` : `${id}-consent`}
            placeholder={newsletter.placeholder ?? t("home.newsletterPlaceholder")}
            className="flex-1 min-w-0 h-[48px] rounded-full border border-sapil-line-2 bg-sapil-card px-[20px] text-[15px] focus:outline-none focus:border-sapil-ink placeholder:text-[#757575]"
          />
          <Button aria-busy={Boolean(signup.busy) || undefined} type="submit" disabled={signup.busy}>
            <BusyLabel busy={Boolean(signup.busy)} status={shop("newsletter.sending")}>{newsletter.buttonLabel ? <ContentText>{newsletter.buttonLabel}</ContentText> : t("home.newsletterButton")}</BusyLabel>
          </Button>
        </form>
        {error ? (
          <p id={`${id}-err`} role="alert" className="text-[13px] text-sapil-sale mt-[8px]">
            {error}
          </p>
        ) : null}
        <p id={`${id}-consent`} className="text-[12px] text-sapil-muted mt-[8px]">
          {consent}
        </p>
      </Wrap>
    </HomeSection>
  );
}
