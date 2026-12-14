# SheDrive

A women-only, verification-first car marketplace for South Africa.

SheDrive verifies sellers and vehicles, coordinates an independent inspection, and keeps money out
of the platform's hands: cash deals settle through an independent attorney's trust account, and
financed deals are paid by a partner bank on transfer. The deal state machine, verification gates,
fraud rules engine and escrow flow are all implemented in this repository.

The guiding rule: **SheDrive never holds client money, never lends, and never gives financial
advice.** The platform verifies, coordinates and records. An independent attorney's trust account
custodies cash deals; a partner bank finances and pays on financed deals.

---

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # domain, persistence, auth, storage and adapter tests
npm run test:e2e     # Chromium E2E (run: npx playwright install chromium)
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
| `/login` | Phone OTP or passkey sign-in |
| `/account/security` | Add a passkey |
| `/step-up` | Fresh OTP for money-adjacent actions |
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
    adapters/             KYC, vehicle data, escrow, finance, notifications
    auth/                 OTP, passkeys, sessions, step-up, CSRF
    storage/              envelope encryption, scanning, retention, blob store
    repo/                 repository interface, memory + Postgres implementations
    services/             listing, deal, catalog
    audit.ts              hash-chained, append-only audit log
    seed.ts               deterministic demo data
  app/                    Next.js App Router UI + API routes
db/migrations/            SQL migration for the Postgres entity store
docs/                     anti-scam, escrow, compliance, legal brief, persistence, integrations, security
prisma/schema.prisma      normalised target schema (Phase 2)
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

## Adapters and persistence

| Concern | Default (zero setup) | Production path |
| --- | --- | --- |
| Database | `MemoryRepo` + seed | `PostgresRepo` when `DATABASE_URL` is set |
| KYC | `MockKycProvider` | `SmileIdProvider` (`KYC_PROVIDER=smileid`) |
| Vehicle data | `MockVehicleDataProvider` | `HttpVehicleDataProvider` (`VEHICLE_DATA_PROVIDER=http`) |
| Attorney escrow | `MockAttorneyEscrow` | `HttpAttorneyEscrow` (`ESCROW_MODE=http`) |
| Bank finance | `MockFinancePartner` | Contract defined, implementation pending |
| Notifications | `ConsoleNotificationService` | Twilio/Infobip, Postmark/SendGrid |

```bash
# Postgres mode
export DATABASE_URL=postgresql://user:pass@host:5432/shedrive
npm run db:migrate
npm run dev
```

Persistence design and trade-offs: `docs/persistence.md`.
Provider contracts and the sandbox go-live checklist: `docs/integrations.md`.

The Postgres repository is verified against embedded Postgres (PGlite) in
`src/server/repo/postgres.test.ts`. The Smile ID and bureau adapters are verified against local
conformance servers in `src/server/adapters/adapters.test.ts`. Neither has been run against a live
sandbox — no credentials are present in this environment.

## Authentication and documents

- **Auth:** phone OTP or passkey, server-side sessions (only the token hash is stored), CSRF on
  every mutation, and a 10-minute step-up grant for releasing money, refunding, admin overrides and
  document deletion. The demo cookie switcher is gone.
- **Documents:** AES-256-GCM envelope encryption, malware scanning before encryption, MIME/magic
  validation, access checks, audit on every read, and retention (5 years for FICA/KYC/DEAL, legal
  hold overrides). Local disk or S3-compatible storage; daily retention sweep.
- **Escrow:** the firm contract adapter, signed webhooks, and deal status updates.

Design, flow, threat model and the production checklist: `docs/security.md`.

Dev defaults: `AUTH_DEV_ECHO_OTP=true` shows the code, and the console SMS adapter never logs it.
Production refuses to start auth or document storage without `OTP_PEPPER` and
`DOCUMENT_ENCRYPTION_KEY`.

---

## Before production

- Run the migration and a smoke test against the managed Postgres you will actually use; move
  migrations into CI and add row-level locking for money-adjacent writes (`docs/persistence.md`).
- Harden auth (`docs/security.md`): distributed rate limits, session rotation on step-up, account
  recovery, a session-management screen, and a Playwright virtual-authenticator test for passkeys.
  Make passkey step-up mandatory for admin and attorney roles.
- Move document blobs to object storage with SSE-KMS, a real malware scanner, and a scheduled
  retention sweep. Rotate the KEK through a KMS/HSM.
- Complete the sandbox verification for KYC and vehicle data (`docs/integrations.md`), then build
  the attorney-escrow and bank-finance adapters against the firms' actual systems.
- Rate limiting at the edge, WAF, secrets management, observability, PII-scrubbed logs.
- The legal work in `docs/compliance-register.md` and `docs/legal-brief.md`: attorney opinion on
  the women-only model, the agent-vs-dealer line, the FICA position, and the finance-referral
  character.

Read `docs/anti-scam.md` before changing the rules engine. Read `docs/escrow-flow.md` before
changing anything about money.
