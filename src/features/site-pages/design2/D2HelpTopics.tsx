"use client";

import { useState } from "react";
import { CmsCtaLink } from "@/features/cms/components/CmsCtaLink";

export type D2HelpTopic = {
  id: string;
  label: string;
  /** Over the answer: "You pay the shipping". */
  eyebrow?: string | null;
  /** The answer's title. */
  title?: string | null;
  text: string;
  ctaLabel: string;
  href: string | null;
  whatsappMessage: string | null;
};

/** The market's WhatsApp link with the topic's first message (https links only). */
export function whatsappWithText(
  whatsappUrl: string | null,
  message: string | null,
): string | null {
  if (!whatsappUrl || !message) return null;
  try {
    const url = new URL(whatsappUrl);
    if (url.protocol !== "https:") return null;
    url.searchParams.set("text", message);
    return url.toString();
  } catch {
    return null;
  }
}

/**
 * "What do you need help with?": one topic shown at a time, picked with the pills; each shows its
 * line, its button and a WhatsApp chat that starts with the topic's message.
 */
export function D2HelpTopics({
  heading,
  topics,
  topicsLabel,
  askOnWhatsApp,
  whatsappUrl,
}: {
  heading: string;
  topics: D2HelpTopic[];
  topicsLabel: string;
  askOnWhatsApp: string;
  whatsappUrl: string | null;
}) {
  const [current, setCurrent] = useState(topics[0]?.id ?? "");
  const topic = topics.find((item) => item.id === current) ?? topics[0];
  if (!topic) return null;
  const chat = whatsappWithText(whatsappUrl, topic.whatsappMessage);
  return (
    <section className="d2-gutter">
      <div className="relative -mt-7 flex flex-col gap-6 d2-card px-5 py-6 md:-mt-14 md:p-8">
        <h2 className="text-title-sm leading-6.5 font-medium md:text-title md:leading-7">
          {heading}
        </h2>
        <div
          aria-label={topicsLabel}
          className="flex flex-wrap gap-2.5"
          role="group"
        >
          {topics.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === topic.id}
              onClick={() => setCurrent(item.id)}
              className="inline-flex min-h-11.5 cursor-pointer items-center justify-center rounded-full border border-d2-line-strong bg-white px-5 py-2 text-center text-body leading-5.5 text-d2-espresso hover:border-d2-espresso focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-d2-copper aria-pressed:border-d2-espresso aria-pressed:bg-d2-espresso aria-pressed:text-white"
            >
              {item.label}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4.5 border-t border-d2-line pt-6">
            <div className="flex flex-[1_1_340px] flex-col gap-1.5">
              {topic.eyebrow ? (
                <p className="d2-eyebrow text-d2-copper">{topic.eyebrow}</p>
              ) : null}
              {topic.title ? (
                <p className="text-title leading-7 font-medium">{topic.title}</p>
              ) : null}
              <p
                className={
                  topic.title
                    ? "text-body-lg leading-6.75 text-d2-cocoa"
                    : "text-title-sm leading-7"
                }
              >
                {topic.text}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {topic.href ? (
                <CmsCtaLink href={topic.href} className="d2-btn d2-btn-primary">
                  {topic.ctaLabel}
                </CmsCtaLink>
              ) : null}
              {chat ? (
                <a
                  className="d2-btn d2-btn-outline"
                  href={chat}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {askOnWhatsApp}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
