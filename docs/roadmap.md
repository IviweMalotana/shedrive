# Build roadmap

A realistic sequence for a small team (1 product, 1–2 engineers, 1 designer, fractional
compliance/legal, 1 Trust & Safety lead). Timelines assume part-time legal input — the legal track
is usually the critical path, not the code.

---

## Phase 0 — Foundations (4–6 weeks, parallel)

**Legal / compliance**
- Attorney opinion: women-only model, agent-vs-dealer, finance referral, Second-Hand Goods.
- POPIA: Information Officer, PAIA manual, privacy notice, RoPA.
- FICA position confirmed; if required, goAML registration and RMCP.
- Attorney firm shortlisted and mandate agreed.
- Bank / dealer-of-record conversations opened.

**Product**
- Lock the deal state machine and gate list (this skeleton is the draft).
- Fee model and unit economics on a R150k, R250k and R500k car.
- Brand and trust narrative.

**Exit criteria:** written opinion received; attorney firm signed; one bank or dealer-of-record
interested enough to scope.

---

## Phase 1 — Concierge MVP (8–12 weeks)

One metro (Cape Town or Johannesburg). 30–50 cars. Manual where it helps.

**Build**
- Auth: phone OTP + passkey, session, device binding.
- Seller onboarding: ID/liveness, bank verification, RC1 upload, vehicle capture.
- Vehicle history adapter (real provider) + inspection booking.
- Listing review queue with the rules engine and audit chain.
- Buyer onboarding: KYC, sanctions, pre-qualification (soft).
- Deal room: attorney trust route, document e-sign, transfer tracking, handover protocol.
- Admin: review queue, deal oversight, audit export.
- Notifications: email + SMS.

**Ops**
- Trust & Safety playbook and SLAs.
- Handover protocol and safe-location list.
- Dispute and complaints process.
- Manual fraud review of every deal for the first 50.

**Exit criteria:** 20 completed deals, zero unrecovered fraud losses, median time-to-live under 48h,
dispute rate under 5%.

---

## Phase 2 — Financed deals and scale (12–16 weeks)

- Bank integration or dealer-of-record partnership live.
- Finance application tracking, decision webhooks, payout instruction.
- Warranty/insurance partner (FSP-licensed) integrated.
- Second metro.
- Mobile PWA or React Native app.
- Fraud tooling: device intelligence, behavioural scoring, image hashing, document forensics.
- Self-service listing with automated gates; human review only for flags.

**Exit criteria:** 30%+ of deals financed; bank partner satisfied with conversion and loss rates;
CAC payback under 6 months.

---

## Phase 3 — Defensible moat (ongoing)

- Own inspection network or exclusive capacity.
- Trust tier as a portable reputation signal.
- Data products for insurers and banks (aggregated, POPIA-compliant).
- Dealer-of-record margin optimisation.
- Consider a joint venture with a registered credit provider — never your own book without a
  credit team and capital.

---

## Team and cost shape

| Function | Phase 1 | Notes |
| --- | --- | --- |
| Engineering | 2 | Full-stack + integrations |
| Design | 0.5 | Trust-heavy UI |
| Trust & Safety | 1 | Female-led team; on-call for handovers |
| Ops / inspections | 1 | Coordinate partners |
| Legal / compliance | fractional | The critical path |
| Founder | 1 | Supply, partnerships, bank relationships |

Major cost lines: inspection fees (subsidise early), attorney fees, KYC per verification, vehicle
history per report, insurance, and marketing to seed supply.

---

## Unit economics sketch (R250 000 car)

| Line | Amount |
| --- | --- |
| Success fee 4% | R10 000 |
| Inspection recharge | R1 800 |
| Attorney / escrow recharge | R3 500 |
| KYC + history + fraud tooling | R250 |
| Payment / trust costs | R150 |
| Support + ops allocation | R1 500 |
| **Contribution** | **~R8 400** |
| CAC target | < R4 000 |
| Payback | ~2 deals |

Numbers are illustrative. Validate with real quotes before committing to a fee cap.

---

## What not to build in Phase 1

- Your own lending book.
- A native app.
- A machine-learning fraud model.
- A wallet or stored-value product.
- Dealer inventory tooling.
- Anything that requires SheDrive to hold money.

Each of these adds regulatory surface before the trust loop is proven.
