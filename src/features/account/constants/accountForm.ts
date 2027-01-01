import { accountButton, accountButtonOutline } from "@/styles/accountChrome";

export const accountInputClass =
  "h-11 w-full rounded-md border border-sa-input bg-white px-3.5 text-body-sm text-sa-primary outline-none placeholder:text-sa-muted focus:outline-none focus-visible:outline-none dark:bg-page dark:text-sa-primary";

/** The account forms' dropdown button (shared Select / Combobox): the size and border of their inputs. */
export const accountSelectTrigger =
  "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-sa-input bg-white px-3.5 text-start text-body-sm text-sa-primary outline-none focus-visible:border-terra aria-expanded:border-terra aria-invalid:border-red-600 dark:bg-page";

export const accountBtnPrimary = accountButton;

/**
 * A link to another account page ("Manage addresses", "View payments"): an outlined button with an
 * arrow, so it reads as something to press, not as a line of text (owner, 2026-12-21).
 */
export const accountLinkBtn = `${accountButtonOutline} [&>svg]:text-[var(--copper)]`;

export const accountBtnGhost = accountButtonOutline;

/** "Stop alert": the outlined button of the account page, compact at the end of a row. */
export const accountStopBtn = accountButtonOutline;
