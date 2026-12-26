"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import {
  pdpShare,
  pdpShareBtn,
  pdpShareLabel,
  pdpShareList,
  pdpShareMenu,
  pdpShareOpen,
  pdpShareOption,
  pdpShareOptions,
  pdpShareStatus,
} from "@/styles/pdpChrome";
import { shareLinks } from "../../utils/shareLinks";

const noSubscribe = () => () => {};

/** Native share sheet on touch devices that offer one (checked after hydration). */
function useNativeShare(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () =>
      typeof navigator.share === "function" &&
      window.matchMedia("(pointer: coarse)").matches,
    () => false,
  );
}

/** What can be shared where, for the row and the menu: one list, one set of actions. */
function useShare({ url, title, image }: ShareProps) {
  const t = useShopCopy();
  const native = useNativeShare();
  const [status, setStatus] = useState<"" | "copied" | "failed">("");
  const links = shareLinks({ url, title, image });

  useEffect(() => {
    if (!status) return;
    const id = window.setTimeout(() => setStatus(""), 2500);
    return () => window.clearTimeout(id);
  }, [status]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  async function shareNatively() {
    try {
      await navigator.share({ title, url });
    } catch {
      // Closed by the shopper, or not allowed: nothing to report.
    }
  }

  const all: Array<{ key: string; name: string; href: string | null; icon: ReactNode }> = [
    { key: "whatsapp", name: "WhatsApp", href: links.whatsapp, icon: <WhatsAppIcon /> },
    { key: "facebook", name: "Facebook", href: links.facebook, icon: <FacebookIcon /> },
    { key: "x", name: "X", href: links.x, icon: <XIcon /> },
    { key: "pinterest", name: "Pinterest", href: links.pinterest, icon: <PinterestIcon /> },
  ];

  return {
    native,
    shareNatively,
    copyLink,
    copied: status === "copied",
    statusText: status === "copied" ? t("share.copied") : status === "failed" ? t("share.copyFailed") : "",
    networks: all.flatMap(({ href, ...network }) =>
      href
        ? [{ ...network, href, label: `${t("share.shareOn")} ${network.name} ${t("share.newTab")}` }]
        : [],
    ),
  };
}

type ShareProps = { url: string; title: string; image?: string | null };

/**
 * Quiet share row (blog posts): WhatsApp, Facebook, X, Pinterest and
 * copy link (or the phone's own share sheet). Plain links; `url` is the
 * page's canonical address.
 */
export function PdpShare(props: ShareProps) {
  const t = useShopCopy();
  const share = useShare(props);

  return (
    <div className={pdpShare}>
      <span className={pdpShareLabel} id="pdp-share-label">
        {t("share.share")}
      </span>
      <ul className={pdpShareList} role="list" aria-labelledby="pdp-share-label">
        {share.native ? (
          <li>
            <button type="button" className={pdpShareBtn} onClick={share.shareNatively} aria-label={t("share.native")}>
              <ShareIcon />
            </button>
          </li>
        ) : (
          share.networks.map((network) => (
            <li key={network.key}>
              <a className={pdpShareBtn} href={network.href} target="_blank" rel="noopener noreferrer" aria-label={network.label}>
                {network.icon}
              </a>
            </li>
          ))
        )}
        <li>
          <button type="button" className={pdpShareBtn} onClick={share.copyLink} aria-label={t("share.copy")}>
            {share.copied ? <CheckIcon /> : <LinkIcon />}
          </button>
        </li>
      </ul>
      <span className={pdpShareStatus} role="status" aria-live="polite">
        {share.statusText}
      </span>
    </div>
  );
}

/**
 * The product page's share button, beside the name (owner, 2026-12-26): the phone's own share sheet
 * where there is one, else a small list of the same places as the row.
 */
export function PdpShareMenu(props: ShareProps) {
  const t = useShopCopy();
  const share = useShare(props);
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return (
    <div
      className={pdpShareMenu}
      ref={box}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
      onBlur={(event) => {
        // Only when the keyboard moves on: a click on nothing focusable has no next element.
        if (event.relatedTarget && !box.current?.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        className={pdpShareOpen}
        ref={button}
        onClick={share.native ? share.shareNatively : () => setOpen((now) => !now)}
        aria-label={t("share.native")}
        aria-expanded={share.native ? undefined : open}
        aria-controls={open ? listId : undefined}
      >
        <ShareIcon />
      </button>
      {open ? (
        <ul className={pdpShareOptions} role="list" id={listId}>
          {share.networks.map((network) => (
            <li key={network.key}>
              <a
                className={pdpShareOption}
                href={network.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={network.label}
                onClick={() => setOpen(false)}
              >
                {network.icon}
                <bdi>{network.name}</bdi>
              </a>
            </li>
          ))}
          <li>
            <button type="button" className={pdpShareOption} onClick={share.copyLink}>
              {share.copied ? <CheckIcon /> : <LinkIcon />}
              <span role="status">{share.statusText || t("share.copy")}</span>
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <Icon>
      <path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" />
      <path d="M9.2 8.3c.2-.4.6-.4.8 0l.6 1.4c.1.3 0 .6-.2.8l-.5.5c.6 1.2 1.6 2.2 2.8 2.8l.5-.5c.2-.2.5-.3.8-.2l1.4.6c.4.2.4.6 0 .8-.5.6-1.2.9-1.9.8-2.6-.4-4.8-2.6-5.2-5.2-.1-.7.2-1.4.8-1.8z" />
    </Icon>
  );
}

function FacebookIcon() {
  return (
    <Icon>
      <path d="M14.5 21v-7.5h2.6l.4-3h-3V8.7c0-.9.3-1.5 1.5-1.5h1.6V4.5a20 20 0 0 0-2.4-.1c-2.4 0-3.9 1.4-3.9 4v2.1H8.6v3h2.7V21" />
    </Icon>
  );
}

function XIcon() {
  return (
    <Icon>
      <path d="M4 4l16 16M20 4l-6.4 7.3M10.4 12.7L4 20" />
    </Icon>
  );
}

function PinterestIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M11.2 9.8l-2.4 10.4" />
      <path d="M10.4 13.2c.5.6 1.2.9 2 .9 2 0 3.3-1.8 3.3-3.9 0-2-1.6-3.6-3.9-3.6-2.5 0-4.1 1.8-4.1 3.8 0 .8.3 1.5.8 1.9" />
    </Icon>
  );
}

function LinkIcon() {
  return (
    <Icon>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </Icon>
  );
}

function CheckIcon() {
  return (
    <Icon>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Icon>
  );
}

function ShareIcon() {
  return (
    <Icon>
      <path d="M12 15V3.5M8 7.5l4-4 4 4" />
      <path d="M5 12v7.5h14V12" />
    </Icon>
  );
}
