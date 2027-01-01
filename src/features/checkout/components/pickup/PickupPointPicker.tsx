"use client";

import { useId, useState } from "react";
import { StoreMap } from "@/features/stores/components/map/StoreMap";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { useShopLocale } from "@/lib/i18n/ShopLocaleProvider";
import { usePickupPoints } from "../../hooks/usePickupPoints";
import type { PickupPointOption, PickupPointView } from "../../types/pickupPoint";
import { PICKUP_POINT_ID } from "../../utils/pickupPointId";
import { pickupHoursToday, pickupPointKind, pickupPointList, pickupPointPlace, pickupWeek } from "../../utils/pickupPointText";

/** Each brand's own look: the picker itself is the same in every shop. */
export type PickupPointStyles = {
  root: string;
  title: string;
  text: string;
  error: string;
  input: string;
  button: string;
  link: string;
  /** A point in the list. */
  option: string;
  optionActive: string;
  name: string;
  tag: string;
  map: string;
  pinColor: string;
  activePinColor: string;
};

type PickupPointPickerProps = {
  sessionId: string | null;
  deliveryMethodId: string;
  countryCode: string | null;
  /** The city of the delivery address, as typed so far. */
  city: string;
  chosen: PickupPointView | null;
  disabled: boolean;
  /** Saves the choice; false when it was refused (the page says why). */
  onChoose: (pointId: string) => Promise<boolean>;
  styles: PickupPointStyles;
};

/** The point the order is collected from: the chosen one, or the list and map to choose it from. */
export function PickupPointPicker(props: PickupPointPickerProps) {
  const t = useShopCopy();
  const { chosen, styles, disabled } = props;
  const [changing, setChanging] = useState(false);

  if (chosen && !changing) {
    return (
      <div id={PICKUP_POINT_ID} tabIndex={-1} className={styles.root}>
        <p className={styles.title}>{t("checkout.pickup.chosen")}</p>
        <p className={styles.name}>
          <bdi>{chosen.name}</bdi>
          {chosen.kind ? ` · ${pickupPointKind(chosen, t)}` : null}
        </p>
        <p className={styles.text}>{pickupPointPlace(chosen, t)}</p>
        {chosen.directions ? <p className={styles.text}>{chosen.directions}</p> : null}
        <p className={styles.text}>{t(chosen.kind === "COUNTER" ? "checkout.pickup.counterNote" : "checkout.pickup.codeNote")}</p>
        <button type="button" className={styles.link} disabled={disabled} onClick={() => setChanging(true)}>
          {t("checkout.pickup.change")}
        </button>
      </div>
    );
  }
  return <PickupPointList {...props} onDone={() => setChanging(false)} />;
}

function PickupPointList({
  sessionId,
  deliveryMethodId,
  countryCode,
  city,
  chosen,
  disabled,
  onChoose,
  onDone,
  styles,
}: PickupPointPickerProps & { onDone: () => void }) {
  const t = useShopCopy();
  const locale = useShopLocale();
  const searchId = useId();
  const [saving, setSaving] = useState<string | null>(null);
  const [seen, setSeen] = useState<string | null>(null);
  const list = usePickupPoints({ sessionId, deliveryMethodId, countryCode, city, enabled: true });
  const active = saving ?? seen ?? chosen?.id ?? null;

  async function choose(point: PickupPointOption) {
    if (point.full || saving || disabled) return;
    setSaving(point.id);
    const saved = await onChoose(point.id);
    setSaving(null);
    if (saved) onDone();
  }

  /** A pin shows its point in the list; choosing it stays one clear step. */
  function show(id: string) {
    setSeen(id);
    document.getElementById(`${searchId}-${id}`)?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div id={PICKUP_POINT_ID} tabIndex={-1} role="group" aria-label={t("checkout.pickup.title")} className={styles.root}>
      <p className={styles.title}>{t("checkout.pickup.title")}</p>
      <div className="flex flex-wrap gap-2">
        <input
          id={searchId}
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          className={`${styles.input} min-w-0 flex-[1_1_220px]`}
          aria-label={t("checkout.pickup.search")}
          placeholder={t("checkout.pickup.search")}
          value={list.query}
          onChange={(event) => list.setQuery(event.target.value)}
          // Enter searches; it never places the order.
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
        />
        <button type="button" className={styles.button} disabled={list.locate === "locating"} onClick={list.useMyPlace}>
          {t(list.locate === "locating" ? "stores.locating" : "stores.useLocation")}
        </button>
      </div>
      {list.locate === "denied" || list.locate === "unavailable" ? (
        <p role="alert" className={styles.error}>
          {t(list.locate === "denied" ? "stores.locationDenied" : "stores.locationUnavailable")}
        </p>
      ) : null}

      <p role="status" className={styles.text}>
        {list.loading
          ? t("checkout.pickup.loading")
          : list.failed
            ? t("checkout.pickup.failed")
            : list.total === 0
              ? t("checkout.pickup.none")
              : list.total > list.points.length
                ? t("checkout.pickup.countOf", { shown: list.points.length, count: list.total })
                : t("checkout.pickup.count", { count: list.total })}
      </p>
      {list.failed ? (
        <button type="button" className={styles.link} onClick={list.retry}>
          {t("checkout.pickup.retry")}
        </button>
      ) : null}

      {list.points.length ? (
        <>
          <ul className="m-0 flex max-h-[320px] list-none flex-col gap-2 overflow-y-auto p-0 pe-1">
            {list.points.map((point) => {
              const hours = pickupHoursToday(point.hours, t, locale);
              const week = pickupWeek(point.hours, t, locale);
              const facts = [point.host ? point.name : null, pickupPointKind(point, t), hours, point.freeDays ? t("checkout.pickup.keptFor", { count: point.freeDays }) : null].filter((fact): fact is string => Boolean(fact));
              const distance =
                point.distanceKm == null
                  ? null
                  : t("stores.kmAway", { km: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(point.distanceKm) });
              return (
                <li key={point.id} id={`${searchId}-${point.id}`}>
                  <button
                    type="button"
                    className={`${styles.option} ${point.id === active ? styles.optionActive : ""} w-full text-start`}
                    aria-current={point.id === chosen?.id || undefined}
                    disabled={disabled || point.full || saving !== null}
                    aria-busy={saving === point.id || undefined}
                    onClick={() => void choose(point)}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={styles.name}>{point.host ?? <bdi>{point.name}</bdi>}</span>
                      {point.full ? <span className={styles.tag}>{t("checkout.pickup.full")}</span> : distance ? <span className={styles.tag}>{distance}</span> : null}
                    </span>
                    <span className={`${styles.text} block`}>{pickupPointList([point.address, point.city], t)}</span>
                    <span className={`${styles.text} block`}>
                      {facts.map((fact, index) => (
                        <span key={fact}>
                          {index ? " · " : null}
                          <bdi>{fact}</bdi>
                        </span>
                      ))}
                    </span>
                  </button>
                  {week.length ? (
                    <details className={`${styles.text} mt-1 px-3`}>
                      <summary className="w-fit cursor-pointer py-1 underline">{t("stores.hoursTitle")}</summary>
                      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4">
                        {week.map((day) => (
                          <div key={day.day} className="contents">
                            <dt>{day.day}</dt>
                            <dd className="m-0">{day.hours}</dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <StoreMap
            className={styles.map}
            pins={list.points.flatMap((point) =>
              point.latitude == null || point.longitude == null
                ? []
                : [{ id: point.id, latitude: point.latitude, longitude: point.longitude, title: point.host ?? point.name }],
            )}
            activeId={active}
            onSelect={show}
            pinColor={styles.pinColor}
            activePinColor={styles.activePinColor}
            language={locale}
            label={t("checkout.pickup.map")}
          />
        </>
      ) : null}
      {chosen ? (
        <button type="button" className={styles.link} onClick={onDone}>
          {t("checkout.pickup.keep")}
        </button>
      ) : null}
    </div>
  );
}
