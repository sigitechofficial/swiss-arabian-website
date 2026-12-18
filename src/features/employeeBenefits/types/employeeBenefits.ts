/** Storefront Employee Benefits — identity link + read-only D365 staff-discount view. */

import type { MessageKey } from "@/lib/i18n/messages";
import type { Wording } from "@/lib/i18n/wording";

export type EmployeeLinkStatus = "ACTIVE" | "SUSPENDED" | "REVOKED";

export type EmployeeLinkView = {
  linked: boolean;
  status: EmployeeLinkStatus | null;
  legalEntityCode: string | null;
};

export type EmployeeContextView = {
  isEmployee: boolean;
  employeeLinkStatus: EmployeeLinkStatus | null;
  legalEntityCode: string | null;
  employeeId: string | null;
  personnelNumber: string | null;
  fullName: string | null;
};

export type EmployeeBenefitUnitStatus = "NOT_VERIFIED" | "VERIFIED" | string;

export type EmployeeBenefitRowView = {
  affiliationName: string | null;
  amountLimit: string | null;
  amountUsed: string | null;
  balanceRemaining: string | null;
  lastSyncedAt: string | null;
  unitStatus: EmployeeBenefitUnitStatus | null;
};

export type EmployeeBenefitsView = {
  linked: boolean;
  eligible: boolean | null;
  authority: "D365_STAFF_DISCOUNT";
  financialWriteEnabled: false;
  personnelNumber: string | null;
  fullName: string | null;
  designation: string | null;
  legalEntityCode: string | null;
  benefits: EmployeeBenefitRowView[];
  websiteAccounting: EmployeeWebsiteAccountingView | null;
};

export type EmployeeWebsiteAccountingView = {
  availability: "AVAILABLE" | "UNAVAILABLE_SCHEMA";
  currencyCode: string | null;
  activeProvisionalHolds: string | null;
  paidUsagePendingD365: string | null;
  websiteAvailableAllowance: string | null;
  d365ReconciliationStatus: string | null;
};

export type AcceptEmployeeInvitationResult = {
  status: "ACTIVE";
  alreadyAccepted: boolean;
};

const LINK_STATUSES = new Set<EmployeeLinkStatus>(["ACTIVE", "SUSPENDED", "REVOKED"]);

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function readTrimmed(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text || null;
}

const DECIMAL_RE = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;

/** Display grouping for a decimal STRING. Does not use Number / parseFloat. */
export function formatBenefitQuantity(value: string): string {
  const trimmed = value.trim();
  if (!DECIMAL_RE.test(trimmed)) return trimmed;
  const negative = trimmed.startsWith("-");
  const unsigned = negative ? trimmed.slice(1) : trimmed;
  const dot = unsigned.indexOf(".");
  const intPart = dot === -1 ? unsigned : unsigned.slice(0, dot);
  const frac = dot === -1 ? "" : unsigned.slice(dot + 1);
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const body = frac ? `${grouped}.${frac}` : grouped;
  return negative ? `−${body}` : body;
}

function readLinkStatus(value: unknown): EmployeeLinkStatus | null {
  if (typeof value !== "string") return null;
  const key = value.trim().toUpperCase();
  if (LINK_STATUSES.has(key as EmployeeLinkStatus)) return key as EmployeeLinkStatus;
  return null;
}

export function readEmployeeLink(raw: unknown): EmployeeLinkView {
  const row = asRecord(raw) ?? {};
  const status = readLinkStatus(row.status);
  return {
    linked: row.linked === true && status === "ACTIVE",
    status,
    legalEntityCode: readTrimmed(row.legalEntityCode),
  };
}

/**
 * Backend `isEmployee` only. Never inferred from phone, name, email, or a typed personnel number.
 * Legal entity is whatever the Backend resolved from zoneCode — never derived in the Storefront.
 */
export function readEmployeeContext(raw: unknown): EmployeeContextView {
  const row = asRecord(raw) ?? {};
  const legalEntityCode = trustedLegalEntityCode(readTrimmed(row.legalEntityCode));
  const employeeLinkStatus = readLinkStatus(row.employeeLinkStatus);
  const isEmployee = row.isEmployee === true;
  return {
    isEmployee,
    employeeLinkStatus: isEmployee ? employeeLinkStatus ?? "ACTIVE" : employeeLinkStatus,
    legalEntityCode,
    employeeId: isEmployee ? readTrimmed(row.employeeId) : null,
    personnelNumber: isEmployee ? readTrimmed(row.personnelNumber) : null,
    fullName: isEmployee ? readTrimmed(row.fullName) : null,
  };
}

/** Selected market zone from catalog context — never a customer-typed value. */
export function trustedZoneCode(value?: string | null): string | null {
  const code = value?.trim() || "";
  return code || null;
}

/** Backend-resolved legal entity on a response — never sent as a GET query argument. */
export function trustedLegalEntityCode(value?: string | null): string | null {
  const code = value?.trim().toUpperCase() || "";
  return code || null;
}

function readBenefitRow(raw: unknown): EmployeeBenefitRowView | null {
  const row = asRecord(raw);
  if (!row) return null;
  return {
    affiliationName: readTrimmed(row.affiliationName),
    amountLimit: readTrimmed(row.amountLimit),
    amountUsed: readTrimmed(row.amountUsed),
    balanceRemaining: readTrimmed(row.balanceRemaining),
    lastSyncedAt: readTrimmed(row.lastSyncedAt),
    unitStatus: readTrimmed(row.unitStatus),
  };
}

function readWebsiteAccounting(raw: unknown): EmployeeWebsiteAccountingView | null {
  const row = asRecord(raw);
  if (!row) return null;
  if (row.availability === "UNAVAILABLE_SCHEMA") {
    return {
      availability: "UNAVAILABLE_SCHEMA",
      currencyCode: readTrimmed(row.currencyCode),
      activeProvisionalHolds: null,
      paidUsagePendingD365: null,
      websiteAvailableAllowance: null,
      d365ReconciliationStatus: null,
    };
  }
  if (row.availability !== "AVAILABLE") return null;
  return {
    availability: "AVAILABLE",
    currencyCode: readTrimmed(row.currencyCode),
    activeProvisionalHolds: readTrimmed(row.activeProvisionalHolds),
    paidUsagePendingD365: readTrimmed(row.paidUsagePendingD365),
    websiteAvailableAllowance: readTrimmed(row.websiteAvailableAllowance),
    d365ReconciliationStatus: readTrimmed(row.d365ReconciliationStatus),
  };
}

export function readEmployeeBenefits(raw: unknown): EmployeeBenefitsView {
  const row = asRecord(raw) ?? {};
  const benefits = Array.isArray(row.benefits)
    ? row.benefits.flatMap((item) => {
        const next = readBenefitRow(item);
        return next ? [next] : [];
      })
    : [];
  return {
    linked: row.linked === true,
    eligible: typeof row.eligible === "boolean" ? row.eligible : null,
    authority: "D365_STAFF_DISCOUNT",
    financialWriteEnabled: false,
    personnelNumber: readTrimmed(row.personnelNumber),
    fullName: readTrimmed(row.fullName),
    designation: readTrimmed(row.designation),
    legalEntityCode: readTrimmed(row.legalEntityCode),
    benefits,
    websiteAccounting: readWebsiteAccounting(row.websiteAccounting),
  };
}

export function readAcceptInvitationResult(raw: unknown): AcceptEmployeeInvitationResult {
  const row = asRecord(raw) ?? {};
  return {
    status: "ACTIVE",
    alreadyAccepted: row.alreadyAccepted === true,
  };
}

/**
 * The employee benefits page's texts, by name: `employee.copy.<name>` in `src/messages` (the
 * English lives there only; `useEmployeeBenefitsCopy` says them in the page's language).
 */
export const EMPLOYEE_BENEFITS_COPY_NAMES = [
  "title",
  "eyebrow",
  "intro",
  "adminLink",
  "loyaltyBalance",
  "loyaltyUnavailable",
  "loyaltyUnchanged",
  "connected",
  "connectedHint",
  "notConnected",
  "unavailable",
  "ineligible",
  "emptyBenefits",
  "loadError",
  "websiteAccountingUnavailable",
  "retry",
  "limit",
  "used",
  "remaining",
  "provisionalUse",
  "projectedRemaining",
  "affiliation",
  "lastSynced",
  "unitsUnverified",
  "authority",
  "employeeRef",
  "employeeName",
  "designation",
  "legalEntity",
  "notSpendable",
  "support",
  "rewardsSeparate",
  "waitingMarket",
  "acceptTitle",
  "acceptHint",
  "invitationId",
  "claimSecret",
  "acceptSubmit",
  "acceptSubmitting",
  "acceptSuccess",
  "acceptAlready",
] as const;

export type EmployeeBenefitsCopyName = (typeof EMPLOYEE_BENEFITS_COPY_NAMES)[number];

/** The backend's reason an invitation could not be accepted, as the shopper reads it. */
const INVITATION_REASONS: Record<string, MessageKey> = {
  "Invitation is not active": "employee.invite.notActive",
  "An active employee link already exists": "employee.invite.alreadyLinked",
  "Employee is not eligible for a new link": "employee.invite.notEligible",
  "Invitation cannot be accepted": "employee.invite.cannotAccept",
};

/** Why accepting failed: our sentence for a known reason, else the server's own sentence. */
export function acceptInvitationMessage(message: string | undefined): Wording {
  const text = message?.trim() ?? "";
  const key = INVITATION_REASONS[text];
  if (key) return { key };
  return text ? { text } : { key: "employee.invite.failed" };
}
