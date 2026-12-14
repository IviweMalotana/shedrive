# Anti-scam model and defensibility

This document is the design authority for fraud controls. If code and this document disagree,
this document wins until it is deliberately revised.

---

## 1. What we are defending

| Asset | Why it matters | Worst case |
| --- | --- | --- |
| Buyer's money | Often a family's largest purchase after a home | Life-changing loss, no recourse |
| Seller's vehicle | Handing over a car is irreversible | Car gone, payment reversed or never made |
| Personal safety | Private handovers are a physical risk, especially for women | Robbery, hijacking, assault |
| Personal data | ID numbers, addresses, bank confirmations | Identity theft, stalking, harassment |
| Platform integrity | One bad deal poisons the network | Reputational collapse, regulator attention |
| Banking relationships | Banks will de-accredit a leaky originator | Loss of finance channel |

The threat model assumes a **motivated, patient fraudster**, not an opportunistic one. Car sales
are high-value and the paperwork is forgeable, so the controls must assume documents lie.

---

## 2. Threat actors

1. **Ghost seller** — lists a car they do not own, collects a deposit, disappears.
2. **Cloned vehicle** — a stolen or written-off car re-identified with a clean VIN and papers.
3. **Encumbered seller** — sells a car still financed, takes the money, never settles the bank.
4. **Odometer / history fraud** — clocked or repaired write-off sold as clean.
5. **Payment fraud** — fake proof of payment, reversed EFT, third-party payer, or an account
   change right before payout.
6. **Money laundering** — a high-value car used to move proceeds of crime.
7. **Account takeover** — a genuine account is hijacked to list or buy.
8. **Insider** — a staff member or partner who can see documents or influence release.
9. **Collusive pair** — buyer and seller collude to defraud a bank or insurer.
10. **Harassment / stalking** — using the marketplace to locate a woman.

---

## 3. Fraud taxonomy → controls

Each row maps a fraud type to preventive, detective and corrective controls. This is the table to
bring to an insurer, a bank partner, or a regulator.

| Fraud | Prevent | Detect | Correct |
| --- | --- | --- | --- |
| Ghost seller | Verified identity, bank name match, RC1 in seller's name, no live listing without inspection | Rule `VEH-006` (seller not owner), duplicate identity `ID-004`, device sharing `BEH-004` | Block listing, suspend account, preserve evidence, report if warranted |
| Cloned vehicle | VIN + engine match to RC1, independent physical inspection | `VEH-001`, `VEH-002`, `VEH-007`, image reuse `VEH-008` | Hard block, SAPS report, notify prior owner/insurer where lawful |
| Encumbered seller | Settlement letter verified **directly with the bank**, not a PDF from the seller | `VEH-004` | Block publication/release; require bank settlement confirmation |
| Odometer fraud | Mileage captured at inspection, history report | `VEH-005` | Block, correct listing, disclose to buyer |
| Fake payment | No release on screenshots, only cleared funds in trust | `PAY-002`, `PAY-001` | Freeze, investigate, refund via attorney |
| Account change fraud | 24-hour cooling period on beneficiary changes, dual approval | `PAY-003` | Hard block payout, call-back to verified number |
| Money laundering | FICA CDD, sanctions/PEP screening, source-of-funds on EDD, cash refused | `SAN-001`, `SAN-002`, cash `PAY-004` | STR to FIC, freeze, exit relationship |
| Account takeover | Passkeys/2FA, device binding, step-up auth, session anomaly detection | `BEH-005`, new-device signals | Lock account, re-verify, notify user |
| Insider | Least privilege, maker-checker, immutable audit, segregation of duties | Audit-chain verification, access review | Disciplinary + criminal referral, rotate access |
| Collusion | Independent valuation, bank affordability, anomaly detection | Price/velocity/market rules | Refer to bank/insurer, exit |
| Stalking | Masked contact, in-app messaging only, no address disclosure, safe handover locations | Off-platform contact `BEH-006` | Remove data, ban, support the member, SAPS if needed |

---

## 4. Defence in depth

```
Layer 0  Eligibility      women-only membership, SA ID, age, sanctions
Layer 1  Identity         liveness, face match, duplicate identity, device
Layer 2  Ownership        RC1 in seller name, bank name match, address
Layer 3  Vehicle          VIN/engine, stolen, write-off, finance, mileage, images
Layer 4  Inspection       independent physical inspection + roadworthy
Layer 5  Money            attorney trust or bank payout; no cash; no third party
Layer 6  Transfer         ownership lodged before release
Layer 7  Handover         approved location, identity re-check, check-in/out
Layer 8  Aftercare        dispute window, freeze, human review, audit
```

A fraudster must defeat **every layer that applies**, not the weakest one. The layers are
deliberately owned by different parties: the inspector does not work for the seller, the attorney
does not work for the platform, and the bank does its own KYC.

---

## 5. Decision policy

### Signals and weights

Each rule returns a signal with a category, severity, weight, human-readable detail and optional
evidence. Weights are additive. A hard block forces `BLOCK` regardless of score.

| Band | Score | Decision | Meaning |
| --- | --- | --- | --- |
| LOW | 0–24 | `ALLOW` | Proceed automatically |
| MEDIUM | 25–49 | `ALLOW` | Proceed, but logged; may trigger step-up |
| HIGH | 50–74 | `REVIEW` | Human decides before the next money-adjacent step |
| CRITICAL | 75+ or hard block | `BLOCK` | Cannot proceed; appeal only |

Why additive rather than a trained model at launch: **explainability**. A regulator, a bank
partner or a court can read the list. A model can be added later as one signal among many, never as
the sole decision-maker.

### Hard blocks

Stolen, write-off, VIN/engine mismatch, sanctions, duplicate identity, third-party payer,
last-minute bank change, release before transfer, suspended account. These are policy decisions,
not risk opinions. They can only be cleared by **new evidence** (for example, a corrected NaTIS
record), not by an override.

### Overrides

An admin override requires: a written reason, the admin's identity, the before/after decision, and
an audit entry. Overrides are reviewed weekly. A pattern of overrides by one admin is itself a
signal.

---

## 6. Why the decisions are defensible

Defensibility is the ability to answer, months later: *what did you know, when did you know it,
what did you do, and why?*

1. **Named rules.** No anonymous score. Every point traces to a rule ID with a description.
2. **Evidence attached.** The signal carries the values that triggered it (e.g. payer name vs
   verified name), not just a boolean.
3. **Immutable decision record.** `RiskAssessment` stores the signal list, score, band, decision,
   timestamp and decider. It is never edited; a new assessment supersedes it.
4. **Hash-chained audit log.** Each entry commits to the previous hash. Tampering is detectable by
   recomputing the chain (`verifyAuditChain`).
5. **Consistent policy.** The same context produces the same decision. There is no "vibes" path.
6. **Human in the loop for hard cases.** `REVIEW` and `BLOCK` land in a queue with the same
   evidence the system saw.
7. **Reasoned overrides.** Every override has a reason and an owner.
8. **Retention.** Decisions and evidence are kept for the statutory period (FICA: five years) and
   for the life of any dispute or litigation hold.
9. **Appeal path.** A member can contest a decision; the appeal and outcome are recorded.
10. **Regulator-ready.** The audit trail can be exported in a structured form without
    reconstructing history from logs.

What this does **not** do: it does not make the platform liable for a seller's lie. The terms
scope verification to the checks performed, and the inspection report is the condition authority.
But it does mean the platform can show it acted reasonably.

---

## 7. Human review

- Queue SLA: high-risk items within 4 business hours; blocks within 1 business day.
- Reviewer sees: listing, vehicle, seller, signal list, documents, device graph, prior history.
- Reviewer cannot see raw ID numbers (tokenised) unless a specific, logged escalation is approved.
- Decisions require a written reason of at least a few words; free-text "ok" is rejected by the API.
- A second reviewer is required for: releasing a hard block, refunding from trust, overriding a
  sanctions hit.
- Every reviewer action is audited with their identity and role.

---

## 8. Metrics to run the function

| Metric | Why |
| --- | --- |
| Fraud loss per R1m transacted | The only number that matters commercially |
| Block rate by rule | Finds rules that are too noisy or too quiet |
| False-positive rate (appeals upheld) | Protects legitimate sellers |
| Time to review (p50/p95) | Queue health |
| Dispute rate and uphold rate | Product quality |
| Chargeback / reversal rate | Payment control health |
| Account takeover reports | Auth health |
| Override rate per admin | Insider risk |
| % deals with complete evidence pack | Defensibility |

---

## 9. Residual risks (accept explicitly)

| Risk | Why it remains | Mitigation |
| --- | --- | --- |
| A perfect forged RC1 | NaTIS verification is not universally API-accessible | Physical inspection + VIN + direct bank settlement checks |
| Buyer pays outside the platform | Users can always choose to | Warnings, no-support policy, education, in-app only messaging |
| Insider collusion | Any human process can be corrupted | Maker-checker, audit, access review, insurance |
| Bank declines private-sale finance | Bank policy, not ours | Dealer-of-record partner; cash escrow path |
| Women-only legal challenge | Legal position is arguable, not certain | Attorney opinion, documented s14 rationale, appeal path |
| Model drift if ML added | Models decay | Keep rules as the backbone; monitor and version models |

---

## 10. Code map

| Concept | File |
| --- | --- |
| Rules and scoring | `src/domain/risk.ts` |
| Gates | `src/domain/gates.ts` |
| State machine | `src/domain/deal.ts` |
| Trust tiers | `src/domain/trust.ts` |
| Audit chain | `src/server/audit.ts` |
| Review queue UI | `src/app/admin/review/page.tsx` |
| Tests | `src/domain/*.test.ts` |
