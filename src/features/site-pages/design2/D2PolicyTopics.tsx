"use client";

import { readingHeadingSize } from "@/styles/headingSize";
import { useId, useRef, useState } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";

export type D2PolicyTopic = { id: string; title: string; html: string };

/**
 * A long policy read one topic at a time (Design 2, Terms): "Show the full text" and the topic list
 * on the start side (a menu on small screens), the open topic's own text, and the next topic. Every
 * topic stays in the page (hidden ones too), so search engines and the browser's find read it all.
 */
export function D2PolicyTopics({
  topics,
  bodyClassName,
}: {
  topics: D2PolicyTopic[];
  bodyClassName: string;
}) {
  const t = useShopCopy();
  const selectId = useId();
  const [index, setIndex] = useState(0);
  const [all, setAll] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const go = (next: number) => {
    setAll(false);
    setIndex(next);
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const current = topics[index];
  if (!current) return null;
  const previous = topics[index - 1];
  const next = topics[index + 1];

  return (
    <div ref={top} className="grid scroll-mt-6 grid-cols-1 gap-8 lg:grid-cols-[minmax(0,375px)_1fr] lg:gap-18">
      <div className="flex flex-col gap-5">
        <button
          type="button"
          aria-pressed={all}
          onClick={() => setAll((value) => !value)}
          className="d2-btn d2-btn-outline self-start"
        >
          {all ? t("designPages.showOneTopic") : t("designPages.showFullText")}
        </button>
        <div className="lg:hidden">
          <label htmlFor={selectId} className="mb-2 block d2-eyebrow text-d2-copper">
            {t("designPages.policyTopics")}
          </label>
          <select
            id={selectId}
            value={index}
            onChange={(event) => go(Number(event.target.value))}
            className="min-h-11.5 w-full rounded-full border border-d2-line-strong bg-white px-5 text-body text-d2-espresso"
          >
            {topics.map((topic, position) => (
              <option key={topic.id} value={position}>
                {topic.title}
              </option>
            ))}
          </select>
        </div>
        <nav aria-label={t("designPages.policyTopics")} className="hidden lg:block">
          <ol className="flex flex-col border-t border-d2-line">
            {topics.map((topic, position) => (
              <li key={topic.id} className="border-b border-d2-line">
                <button
                  type="button"
                  aria-current={!all && position === index ? "true" : undefined}
                  onClick={() => go(position)}
                  className="w-full cursor-pointer border-s-3 border-transparent py-3 ps-0 text-start text-body leading-5.5 text-d2-espresso hover:text-d2-copper aria-[current=true]:border-d2-copper aria-[current=true]:ps-3.5 aria-[current=true]:font-medium aria-[current=true]:text-d2-copper"
                >
                  {topic.title}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div className="min-w-0">
        {topics.map((topic, position) => (
          <article
            key={topic.id}
            hidden={!all && position !== index}
            className="border-t border-d2-espresso pt-6 not-first:mt-12"
          >
            <h2 className={`${readingHeadingSize} font-normal`}>{topic.title}</h2>
            <div className={`${bodyClassName} mt-5`} dangerouslySetInnerHTML={{ __html: topic.html }} />
          </article>
        ))}
        {all ? null : (
          <div className="mt-12 flex flex-wrap gap-3 border-t border-d2-line pt-6">
            {next ? (
              <button type="button" onClick={() => go(index + 1)} className="d2-btn d2-btn-primary">
                {t("designPages.nextTopic", { title: next.title })}
              </button>
            ) : null}
            {previous ? (
              <button type="button" onClick={() => go(index - 1)} className="d2-btn d2-btn-outline">
                {t("designPages.previousTopic")}
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
