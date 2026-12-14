# SheDrive — skeleton

A women-only, verification-first car marketplace for South Africa. Working title.

This is a **runnable skeleton**, not a finished product. It exists to make the hard parts
concrete: the deal state machine, the verification gates, the fraud rules engine, and the
attorney-trust escrow flow.

The guiding rule: **SheDrive never holds client money, never lends, and never gives financial
advice.** The platform verifies, coordinates and records. An independent attorney's trust account
custodies cash deals; a partner bank finances and pays on financed deals.

---

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # domain tests (state machine, gates, risk rules)
npm run typecheck
```

Node 20+ required. Everything is in-memory, so there is no database or Docker to set up. The seed
loads automatically on first request and resets when the dev server restarts.

Useful routes:

| Route | What it shows |
| --- | --- |
| `/` | Landing page with trust pillars and live listings |
| `/browse` | Verified inventory |
| `/listings/lst_polo` | Listing with verification evidence and risk signals |
| `/sell` | Listing wizard — runs the real rules engine on submit |
| `/deals/deal_polo` | Deal room with escrow conditions and gated transitions |
| `/admin/review` | Trust & Safety queue with an intact audit-chain check |
| `/trust` | Public explanation of the vetting pipeline |
| `/api/health` | Health check |

Try the demo: on `/deals/deal_polo` the deal is at `HANDOVER_CONFIRMED`; the next step is
`FUNDS_RELEASED`, and it only works because the transfer is lodged, handover is confirmed and the
seven-day dispute window has elapsed. Then open `/sell` and submit a VIN containing `STOLEN` to
watch the rules engine hard-block it.

---

## Architecture

```
src/
  domain/                 pure TypeScript, no I/O
    types.ts              entities
    risk.ts               22 named fraud rules + scoring
    gates.ts              5 hard verification gates
    deal.ts               deal/escrow state machine
    trust.ts              derived trust tiers
    integrations.ts       provider contracts
  server/
    adapters/             mock KYC, vehicle data, attorney escrow, bank finance
    services/             listing, deal, catalog
    audit.ts              hash-chained, append-only audit log
    db.ts / seed.ts       in-memory store (replace with Postgres)
  app/                    Next.js App Router UI + API routes
docs/                     anti-scam model, escrow flow, compliance register, mandate
prisma/schema.prisma      target PostgreSQL schema (not wired up yet)
```

Design rules the code enforces:

1. **Domain is pure.** No database or network calls inside `src/domain`. That is why the state
   machine and rules engine are testable in milliseconds.
2. **Gates are separate from risk.** Risk decides whether a human looks. A gate decides whether
   the transaction is structurally allowed. Both must pass.
3. **Hard blocks cannot be scored away.** A stolen VIN or a third-party payer is a block, not a
   high score.
4. **Every decision is explainable.** A `RiskAssessment` carries the rule IDs, weights, evidence
   and a human-readable reason list.
5. **Audit is tamper-evident.** Each audit entry hashes the previous one. Editing history breaks
   the chain and `/admin/review` surfaces it.

---

## What is mocked

| Adapter | Real provider examples |
| --- | --- |
| `MockKycProvider` | Smile ID, ThisIsMe, Yoti, SEON, Metamap |
| `MockVehicleDataProvider` | TransUnion Auto, Lightstone, CheckSure, AA |
| `MockAttorneyEscrow` | A real law firm's matter system + trust account |
| `MockFinancePartner` | WesBank, Absa, Standard Bank, Nedbank MFC, Capitec |
| `ConsoleNotificationService` | Twilio/Infobip (SMS), Postmark/SendGrid (email) |

Swap an adapter by implementing the contract in `src/domain/integrations.ts`. Nothing else
changes.

---

## Before production

- Replace the in-memory store with PostgreSQL (`prisma/schema.prisma` is the target).
- Real authentication: passkeys or phone OTP, httpOnly sessions, CSRF, device binding, step-up
  auth for money-adjacent actions.
- Wire real KYC, vehicle-data, escrow and finance adapters, with webhook signature verification.
- File storage with encryption, malware scanning, watermarking and retention rules.
- Rate limiting, WAF, secrets management, observability, PII-scrubbed logs.
- The legal work in `docs/compliance-register.md`: attorney opinion on the women-only model, the
  agent-vs-dealer line, the FICA position, and the finance-referral character.

Read `docs/anti-scam.md` before changing the rules engine. Read `docs/escrow-flow.md` before
changing anything about money.
