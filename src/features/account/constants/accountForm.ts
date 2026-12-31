export const accountInputClass =
  "h-11 w-full rounded-md border border-sa-input bg-white px-3.5 text-body-sm text-sa-primary outline-none placeholder:text-sa-muted focus:outline-none focus-visible:outline-none dark:bg-page dark:text-sa-primary";

/** The account forms' dropdown button (shared Select / Combobox): the size and border of their inputs. */
export const accountSelectTrigger =
  "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-sa-input bg-white px-3.5 text-start text-body-sm text-sa-primary outline-none focus-visible:border-terra aria-expanded:border-terra aria-invalid:border-red-600 dark:bg-page";

export const accountBtnPrimary =
  "inline-flex h-11 items-center justify-center rounded-md bg-terra px-5 text-label font-semibold text-white hover:opacity-90 disabled:opacity-50";

/**
 * A link to another account page ("Manage addresses", "View payments"): an outlined button with an
 * arrow, so it reads as something to press, not as a line of text (owner, 2026-12-21).
 */
export const accountLinkBtn =
  "inline-flex min-h-11 items-center gap-2 rounded-md border border-sa-border bg-white px-4 text-label font-semibold text-sa-primary transition-colors hover:border-terra hover:text-terra focus-visible:border-terra dark:bg-page [&>svg]:shrink-0 [&>svg]:text-terra";

export const accountBtnGhost =
  "inline-flex h-11 items-center justify-center rounded-md border border-sa-border px-4 text-label font-semibold text-sa-primary hover:border-terra disabled:opacity-50";

/** "Stop alert": the outlined button of the account page, compact at the end of a row. */
export const accountStopBtn =
  "inline-flex min-h-10 shrink-0 items-center justify-center rounded-md border border-sa-border bg-white px-3.5 text-caption font-semibold text-sa-primary transition-colors hover:border-terra hover:text-terra focus-visible:border-terra disabled:opacity-60 dark:bg-page";
