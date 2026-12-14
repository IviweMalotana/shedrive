// ---------------------------------------------------------------------------
// Trust tiers
//
// A single number shown on every profile and listing. It is derived, never
// manually assigned, so it cannot be bought or "upgraded" by an admin without
// the underlying evidence existing.
// ---------------------------------------------------------------------------

import type { TrustTier } from "./types";

export interface TrustInput {
  identityVerified: boolean;
  genderVerified: boolean;
  bankVerified: boolean;
  sanctionsClear: boolean;
  vehicleHistoryChecked: boolean;
  inspectionPassed: boolean;
  roadworthy: boolean;
  noHardBlocks: boolean;
  completedDeals: number;
}

export interface TrustResult {
  tier: TrustTier;
  label: string;
  missing: string[];
}

export function computeTrustTier(input: TrustInput): TrustResult {
  const missing: string[] = [];

  if (!input.identityVerified) {
    missing.push("Verify your identity");
    return { tier: 0, label: "Registered", missing };
  }
  if (!input.genderVerified) {
    missing.push("Complete women-only membership verification");
    return { tier: 1, label: "Identity verified", missing };
  }
  if (!input.bankVerified) missing.push("Verify a bank account in your name");

  if (!input.bankVerified) {
    return { tier: 1, label: "Identity verified", missing };
  }

  if (!input.vehicleHistoryChecked) missing.push("Run a vehicle history report");
  if (!input.noHardBlocks) missing.push("Resolve a blocked risk flag");
  if (!input.vehicleHistoryChecked || !input.noHardBlocks) {
    return { tier: 2, label: "Verified seller", missing };
  }

  if (!input.inspectionPassed) missing.push("Pass an independent inspection");
  if (!input.roadworthy) missing.push("Upload a valid roadworthy certificate");
  if (!input.inspectionPassed || !input.roadworthy) {
    return { tier: 3, label: "Verified vehicle", missing };
  }

  if (!input.sanctionsClear) missing.push("Complete sanctions screening");
  if (input.completedDeals < 1) missing.push("Complete your first escrow-protected deal");

  return {
    tier: 4,
    label: "Escrow ready",
    missing,
  };
}

export const TIER_LABELS: Record<TrustTier, string> = {
  0: "Registered",
  1: "Identity verified",
  2: "Verified seller",
  3: "Verified vehicle",
  4: "Escrow ready",
};
