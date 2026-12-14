import type { DocumentRecord, RetentionClass } from "@/domain/types";

const YEAR_MS = 365 * 24 * 60 * 60_000;

/** Years to keep, by class. `null` means indefinite (legal hold / dispute). */
export const RETENTION_YEARS: Record<RetentionClass, number | null> = {
  FICA: 5,
  KYC: 5,
  DEAL: 5,
  DISPUTE: null,
};

export function retentionUntil(
  record: Pick<DocumentRecord, "retentionClass" | "uploadedAt">,
): Date | null {
  const cls = record.retentionClass ?? "DEAL";
  const years = RETENTION_YEARS[cls];
  if (years === null) return null;
  return new Date(Date.parse(record.uploadedAt) + years * YEAR_MS);
}

export function isDeletable(
  record: Pick<DocumentRecord, "retentionClass" | "uploadedAt" | "legalHold" | "deletedAt">,
  now = new Date(),
): boolean {
  if (record.deletedAt) return false;
  if (record.legalHold) return false;
  const until = retentionUntil(record);
  if (!until) return false;
  return now.getTime() >= until.getTime();
}

export function defaultRetentionClass(type: DocumentRecord["type"]): RetentionClass {
  switch (type) {
    case "ID":
    case "PROOF_OF_ADDRESS":
    case "RC1":
    case "FINANCE_SETTLEMENT":
      return "FICA";
    case "SALE_AGREEMENT":
    case "ROADWORTHY":
    case "INSPECTION_REPORT":
    case "BANK_CONFIRMATION":
    case "PROOF_OF_PAYMENT":
      return "DEAL";
    default:
      return "DEAL";
  }
}
