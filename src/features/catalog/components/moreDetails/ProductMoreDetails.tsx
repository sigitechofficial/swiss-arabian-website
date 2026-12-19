"use client";

import { useMemo, type ReactNode } from "react";
import { MediaImage } from "@/components/ui/MediaImage";
import { LocaleLink } from "@/lib/i18n/LocaleLink";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { useMarketTimeZone } from "@/lib/storefront/MarketTimeZoneProvider";
import type { StorefrontMetafield, StorefrontMetafieldDisplay } from "../../types/storefrontMetafields";
import {
  detailText,
  formatDetailList,
  type MoreDetailsFormat,
  type MoreDetailsWords,
} from "../../utils/moreDetailsFormat";
import { fileName, isExternalHref, isImageFile, referenceHref } from "../../utils/storefrontMetafields";

/** A brand's look for the block: its own tokens, never another site's. */
export type MoreDetailsClasses = {
  /** The `<dl>` holding the rows. */
  list: string;
  row: string;
  term: string;
  /** The value; long values must wrap (`[overflow-wrap:anywhere]`). */
  value: string;
  link: string;
  /** A row of pictures (a file list). */
  images: string;
  image: string;
  /** Several links or mixed values in one value. */
  items: string;
};

/** The longest side of a picture in the block when the file has no size of its own. */
const IMAGE_BOX = 160;

function imageSize(display: Extract<StorefrontMetafieldDisplay, { kind: "file" }>) {
  const width = display.width ?? IMAGE_BOX;
  const height = display.height ?? IMAGE_BOX;
  const scale = Math.min(1, IMAGE_BOX / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function DetailLink({ href, classes, words, children }: { href: string; classes: MoreDetailsClasses; words: MoreDetailsWords; children: ReactNode }) {
  if (isExternalHref(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes.link} data-external="">
        {children}
        <span aria-hidden="true" className="ms-1 inline-block rtl:-scale-x-100">
          ↗
        </span>
        <span className="sr-only"> {words.newTab}</span>
      </a>
    );
  }
  return (
    <LocaleLink href={href} className={classes.link}>
      {children}
    </LocaleLink>
  );
}

function DetailValue({
  display,
  label,
  format,
  classes,
}: {
  display: StorefrontMetafieldDisplay;
  /** The field's name: the alt text of a picture that has none of its own. */
  label: string;
  format: MoreDetailsFormat;
  classes: MoreDetailsClasses;
}): ReactNode {
  const text = detailText(display, format);
  if (text != null) {
    return display.kind === "date" ? <time dateTime={display.value}>{text}</time> : text;
  }
  switch (display.kind) {
    case "url":
      return (
        <DetailLink href={display.url} classes={classes} words={format.words}>
          {/* An address is shown exactly as stored, left to right (platform rule 4). */}
          <bdi dir="ltr">{display.url}</bdi>
        </DetailLink>
      );
    case "file":
      if (isImageFile(display)) {
        const size = imageSize(display);
        return (
          <MediaImage
            src={display.url}
            alt={display.alt ?? label}
            width={size.width}
            height={size.height}
            sizes={`${size.width}px`}
            loading="lazy"
            className={classes.image}
          />
        );
      }
      return (
        <DetailLink href={display.url} classes={classes} words={format.words}>
          <bdi>{display.alt ?? fileName(display.url)}</bdi>
        </DetailLink>
      );
    case "reference":
      return (
        <DetailLink href={referenceHref(display)} classes={classes} words={format.words}>
          {display.title}
        </DetailLink>
      );
    case "list": {
      const texts = display.items.map((item) => detailText(item, format));
      if (texts.every((item): item is string => item != null)) return formatDetailList(texts, format.locale);
      const images = display.items.every((item) => item.kind === "file" && isImageFile(item));
      return (
        <ul className={images ? classes.images : classes.items} role="list">
          {display.items.map((item, index) => (
            <li key={index}>
              <DetailValue display={item} label={label} format={format} classes={classes} />
            </li>
          ))}
        </ul>
      );
    }
    default:
      return null;
  }
}

/**
 * The rows of "More details" (`dt` + `dd` pairs), for a brand that adds them to a `<dl>` of its own
 * (Sapil's details card). Names come from the API in the shopper's language; values are formatted
 * in the page language.
 */
export function MoreDetailsRows({
  fields,
  words,
  classes,
}: {
  fields: readonly StorefrontMetafield[];
  words: MoreDetailsWords;
  classes: MoreDetailsClasses;
}) {
  const locale = useShopLocale();
  const timeZone = useMarketTimeZone();
  const format = useMemo<MoreDetailsFormat>(() => ({ locale, timeZone, words }), [locale, timeZone, words]);
  return (
    <>
      {fields.map((field) => (
        <div key={field.key} className={classes.row} data-metafield={field.key}>
          <dt className={classes.term}>{field.label}</dt>
          <dd className={classes.value}>
            <DetailValue display={field.display} label={field.label} format={format} classes={classes} />
          </dd>
        </div>
      ))}
    </>
  );
}

/**
 * "More details" (UAE-G1145): every website-visible field of a product or collection that has no
 * layout of its own (`moreDetailsFields`), so a field added in the admin shows with no code change.
 * Each brand passes its own look and words. No fields: nothing is drawn, not even the heading.
 */
export function ProductMoreDetails({
  fields,
  words,
  classes,
  heading,
}: {
  fields: readonly StorefrontMetafield[] | null | undefined;
  words: MoreDetailsWords;
  classes: MoreDetailsClasses;
  /** The block's heading; left out where the page already names it (a tab's label). */
  heading?: ReactNode;
}) {
  if (!fields?.length) return null;
  return (
    <>
      {heading}
      <dl className={classes.list} data-more-details="">
        <MoreDetailsRows fields={fields} words={words} classes={classes} />
      </dl>
    </>
  );
}
