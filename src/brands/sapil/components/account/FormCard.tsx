"use client";

import { createContext, useContext, type ReactNode } from "react";
import { Eyebrow, Serif } from "../../ui";
import { cx } from "../../ui/shared";

const OpenLayoutContext = createContext(false);

/**
 * Inside the sign-in frame (photo slideshow + form half) the form has no card:
 * a plain centred heading and the form, like Swiss Arabian's auth pages.
 */
export function FormCardOpenLayout({ children }: { children: ReactNode }) {
  return <OpenLayoutContext.Provider value>{children}</OpenLayoutContext.Provider>;
}

/**
 * Design-system form page: a centred white card on paper with a SectionHead-style
 * heading (eyebrow, display title, serif accent). Used by sign-in, account
 * creation, password and tracking forms. Inside `FormCardOpenLayout` it drops
 * the card and eyebrow and shows a plain heading.
 */
export function FormCard(props: FormCardProps) {
  const open = useContext(OpenLayoutContext);
  return open ? <OpenFormCard {...props} /> : <CardFormCard {...props} />;
}

type FormCardProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  accent?: ReactNode;
  lede?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  className?: string;
};

function OpenFormCard({ title, accent, lede, children, footer, className }: FormCardProps) {
  return (
    <div className={cx("w-full", className)}>
      <header className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-[clamp(1.25rem,2.6vw,1.5rem)] font-[400] leading-[1.15] tracking-[-0.01em] text-sapil-ink">
          {title}
          {accent ? <> {accent}</> : null}
        </h1>
        {lede ? <p className="max-w-[24rem] text-[13px] leading-[1.5] text-sapil-ink-2">{lede}</p> : null}
      </header>
      <div className="mt-9">{children}</div>
      {footer ? <div className="mt-6 text-center text-[14px] text-sapil-ink-2">{footer}</div> : null}
    </div>
  );
}

function CardFormCard({
  eyebrow,
  title,
  accent,
  lede,
  children,
  footer,
  wide,
  className,
}: FormCardProps) {
  return (
    <div className={cx("mx-auto w-full py-[48px] max-900:py-[28px]", wide ? "max-w-[640px]" : "max-w-[480px]", className)}>
      <div className="bg-sapil-white rounded-[28px] py-[40px] px-[36px] shadow-[0_1px_2px_rgba(60,45,30,.04),0_24px_48px_-32px_rgba(60,45,30,.3)] max-600:py-[28px] max-600:px-[20px] max-600:rounded-[22px]">
        <header className="text-center mb-[24px]">
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          <h1 className="font-sapil-display text-[clamp(32px,3.6vw,44px)] leading-[1.05] mt-[10px]">
            {title}
            {accent ? (
              <>
                {" "}
                <Serif>{accent}</Serif>
              </>
            ) : null}
          </h1>
          {lede ? <p className="mt-[10px] text-[15px] text-sapil-ink-2">{lede}</p> : null}
        </header>
        {children}
      </div>
      {footer ? <div className="mt-[18px] text-center text-[14px] text-sapil-ink-2">{footer}</div> : null}
    </div>
  );
}

/** Inline form message, announced to screen readers. */
export function FormMessage({ tone, children }: { tone: "error" | "ok"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cx(
        "rounded-[14px] py-[10px] px-[14px] text-[14px] mb-[16px]",
        tone === "error" ? "bg-sapil-p-peach text-sapil-sale" : "bg-sapil-ok-soft text-sapil-ok",
      )}
    >
      {children}
    </p>
  );
}
