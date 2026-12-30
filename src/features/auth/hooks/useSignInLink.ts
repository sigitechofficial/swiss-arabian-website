"use client";

import type { MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { publicPathname } from "@/lib/i18n/localePath";
import { useLocaleConfig } from "@/lib/i18n/ShopLocaleProvider";
import { useLocaleRouter } from "@/lib/i18n/useLocaleRouter";
import { signInHref } from "../utils/signInHref";

export type SignInLink = { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void };

/**
 * A sign-in link that brings the shopper back to this page (signInHref). The address is built
 * from the path, so it renders the same on the server; at click time the page's query and
 * section are added (a plan chosen on /subscriptions?plan=…, a section reached from an email).
 */
export function useSignInLink(): SignInLink {
  const pathname = publicPathname(usePathname() || "/", useLocaleConfig());
  const router = useLocaleRouter();
  const href = signInHref(pathname);
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const full = signInHref(`${pathname}${window.location.search}${window.location.hash}`);
    if (full === href) return;
    event.preventDefault();
    router.push(full);
  };
  return { href, onClick };
}
