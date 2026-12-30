"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { localizeHref } from "./localePath";
import { useLocaleConfig } from "./ShopLocaleProvider";

export function LocaleLink({ href, ...props }: ComponentProps<typeof Link>) {
  const pathname = usePathname() || "/";
  // The market's languages from the page, so the server writes the same address as the browser.
  const config = useLocaleConfig();
  const next = typeof href === "string" ? localizeHref(href, pathname, config) : href;
  return <Link href={next} {...props} />;
}
