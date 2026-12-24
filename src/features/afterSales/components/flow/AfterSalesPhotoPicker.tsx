"use client";

import { Camera, X } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { SizedImage } from "@/components/ui/SizedImage";
import { useShopCopy } from "@/lib/i18n/useShopCopy";
import { orderNotice, orderNoticeTone } from "@/styles/accountChrome";
import { MAX_PHOTO_BYTES, MAX_REQUEST_PHOTOS, checkPhotoFile, type PhotoProblem } from "../../utils/afterSalesPhotos";

/** The limits the texts name come from the same constants the checks use (never typed into the texts). */
const LIMITS = { maxPhotos: MAX_REQUEST_PHOTOS, maxMegabytes: MAX_PHOTO_BYTES / (1024 * 1024) };

/**
 * Decision 1 (21 Dec 2026): optional photos when the item arrived damaged, faulty or wrong.
 * Shared by every brand's return / exchange flow; the files stay in the browser until the
 * request is sent, then go up with it.
 */
export function AfterSalesPhotoPicker({
  photos,
  onAdd,
  onRemove,
}: {
  photos: File[];
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
}) {
  const t = useShopCopy();
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const [problem, setProblem] = useState<PhotoProblem | null>(null);
  const previews = useMemo(() => photos.map((file) => URL.createObjectURL(file)), [photos]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);
  const room = MAX_REQUEST_PHOTOS - photos.length;

  const pick = async (chosen: File[]) => {
    if (chosen.length === 0) return;
    const problems = await Promise.all(chosen.map(checkPhotoFile));
    const bad = problems.find((p): p is PhotoProblem => p !== null);
    if (bad) {
      setProblem(bad);
      return;
    }
    if (chosen.length > room) {
      setProblem("tooMany");
      return;
    }
    setProblem(null);
    onAdd(chosen);
  };

  return (
    <div className="mt-5">
      <p className="m-0 text-label font-semibold text-[var(--brand-ink)]">
        {t("afterSales.photos.title")}{" "}
        <span className="font-normal text-[var(--brand-muted)]">{t("afterSales.optional")}</span>
      </p>
      <p id={hintId} className="m-0 mt-1 text-label leading-[1.5] text-[var(--brand-muted)]">
        {t("afterSales.photos.hint", LIMITS)}
      </p>
      {photos.length > 0 ? (
        <ul className="m-0 mt-3 flex list-none flex-wrap gap-2.5 p-0" aria-label={t("afterSales.photos.chosen")}>
          {photos.map((file, index) => (
            <li key={`${file.name}-${file.size}-${index}`} className="relative size-20 overflow-hidden rounded-[10px] border border-[var(--brand-line)]">
              {/* A local preview of the chosen file (blob: URL): SizedImage shows it as sent. */}
              <SizedImage
                src={previews[index]}
                width={80}
                height={80}
                alt={t("afterSales.photos.photoN", { photoNumber: index + 1 })}
                className="size-full object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  setProblem(null);
                  onRemove(index);
                }}
                className="absolute inset-e-1 top-1 grid size-6 cursor-pointer place-items-center rounded-full bg-white/90 text-[var(--brand-ink)] shadow"
                aria-label={t("afterSales.photos.remove", { photoNumber: index + 1 })}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {room > 0 ? (
        <label
          htmlFor={inputId}
          className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--brand-line)] px-4 py-2 text-label font-medium text-[var(--brand-ink)] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2"
        >
          <Camera size={16} aria-hidden="true" />
          {photos.length > 0 ? t("afterSales.photos.addMore") : t("afterSales.photos.add")}
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            aria-describedby={hintId}
            onChange={(event) => {
              const list = event.target.files ? Array.from(event.target.files) : [];
              event.target.value = "";
              void pick(list);
            }}
          />
        </label>
      ) : (
        <p className="m-0 mt-3 text-label text-[var(--brand-muted)]">{t("afterSales.photos.full")}</p>
      )}
      {problem ? (
        <p role="alert" className="m-0 mt-2 text-label text-red-700">
          {t(`afterSales.photos.problem.${problem}`, LIMITS)}
        </p>
      ) : null}
    </div>
  );
}

/** On the "request sent" screen: the photos going up, done, or a way to try again. */
export function AfterSalesPhotoNotice({
  state,
  count,
  onRetry,
}: {
  state: "sending" | "sent" | "failed";
  count: number;
  onRetry: () => void;
}) {
  const t = useShopCopy();
  if (state === "sending") {
    return <p className="m-0 mt-4 text-body-sm text-[var(--brand-muted)]" role="status">{t("afterSales.photos.sending")}</p>;
  }
  if (state === "sent") {
    return <p className="m-0 mt-4 text-body-sm text-[var(--brand-muted)]" role="status">{t("afterSales.photos.sent", { count })}</p>;
  }
  return (
    <div role="alert" className={`${orderNotice} ${orderNoticeTone.error} mx-auto mt-4 max-w-measure-52`}>
      <p className="m-0">{t("afterSales.photos.failed")}</p>
      <button type="button" onClick={onRetry} className="mt-2 cursor-pointer font-semibold underline underline-offset-4">
        {t("afterSales.photos.retry")}
      </button>
    </div>
  );
}
