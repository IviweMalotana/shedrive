# Money, escrow and the three-party flow

Non-negotiable: **SheDrive never takes custody of client money and never extends credit.**

The platform is an introducer and verifier. Cash deals are custodied by an independent attorney's
trust account. Financed deals are paid by a partner bank. If a flow requires SheDrive to hold a
cent, the flow is wrong.

---

## Roles

| Party | Does | Does not |
| --- | --- | --- |
| **SheDrive** | Verify, inspect-coordinate, record, introduce, invoice a success fee | Hold money, lend, advise on credit, own the car, act as dealer |
| **Seller** | Owns the car, signs the mandate, hands over on transfer | Receive funds outside the agreed route |
| **Buyer** | Pays into trust or is financed, signs, inspects, accepts handover | Pay a third party or a "deposit" off-platform |
| **Attorney firm** | Opens a matter, does independent FICA CDD, holds funds in trust, releases on conditions | Take sides, release early, act without a signed mandate |
| **Bank / finance house** | Affordability, credit decision, settles existing finance, pays balance | Rely on SheDrive's KYC as its own |
| **Dealer of record** (optional) | Is the seller of record on a financed deal so the bank will fund it | Take custody of the buyer's deposit |
| **Inspector** | Physical inspection, roadworthy | Sell, negotiate, or handle money |

---

## Flow A — cash deal, attorney trust (default)

```
Seller        SheDrive         Attorney            Buyer
  |              |                 |                  |
  |-- list ----->|                 |                  |
  |              |-- verify -------|                  |
  |              |-- inspect ------|                  |
  |<-- live -----|                 |                  |
  |              |<--------------- offer -------------|
  |-- accept --->|                 |                  |
  |              |-- open matter ->|                  |
  |              |                 |<-- FICA + pay ---|
  |              |                 |  (trust account) |
  |              |<-- funds in ----|                  |
  |              |    trust        |                  |
  |-- sign sale agreement ---------|----------------->|
  |              |                 |                  |
  |              |-- lodge transfer (Natis) --------->|
  |              |<--------------- handover ----------|
  |              |-- release instruction ------------->|
  |              |                 |-- pay seller --->|
  |              |                 |                  |
  |              |  7-day dispute window, then close  |
```

Sequence in the code: `OFFER_ACCEPTED → BUYER_VERIFIED → SALE_AGREEMENT_SIGNED →
INSPECTION_PASSED → FUNDS_SECURED → TRANSFER_LODGED → HANDOVER_CONFIRMED → FUNDS_RELEASED →
COMPLETED`.

Release conditions (in the mandate, not in a policy doc):

1. Cleared funds in the firm's trust account.
2. Sale agreement signed by both parties.
3. Roadworthy certificate and inspection report on file.
4. Change of ownership lodged with the licensing authority.
5. Handover confirmed by buyer and seller.
6. Seven-day dispute window elapsed with no open dispute.

---

## Flow B — bank-financed deal

```
Buyer applies → bank does KYC + affordability → approves
Bank settles existing finance on the car (if any)
Bank pays balance to seller on lodgement/transfer
SheDrive invoices its success fee separately
```

Key points:

- The bank's KYC is **in addition to** SheDrive's verification, not a replacement.
- The bank will usually require an accredited dealer or a dealer-of-record. Private-sale finance
  exists but is slower and more conditional.
- SheDrive earns a **platform success fee from the seller**, not a credit commission from the
  bank. A bank-paid referral fee can make SheDrive a credit intermediary under the NCA; if that
  model is chosen, register first.
- No advice on which product to take. Comparison, if offered, must be neutral and disclosed.

The `BANK_FINANCE` route in the state machine inserts `FINANCE_APPLIED` and `FINANCE_APPROVED`
and skips the attorney trust funding step. `FUNDS_SECURED` means "bank approval in place".

---

## Flow C — dealer of record (the pragmatic hybrid)

Banks prefer to finance a dealer sale. Many marketplaces solve this with a dealer-of-record:

```
Seller → consents to dealer-of-record sale
Dealer → becomes seller of record on the financed transaction
Bank   → pays the dealer on transfer
Dealer → settles seller, retains an agreed margin
SheDrive → introduces, verifies, coordinates, invoices success fee
Attorney → holds any cash deposit / balance, handles transfer
```

Trade-offs:

- **Pro:** unlocks bank finance without SheDrive needing a dealer code or a credit licence.
- **Pro:** the dealer carries CPA product liability as seller.
- **Con:** margin share; the dealer controls part of the transaction.
- **Con:** the dealer must be vetted and contracted properly; a bad dealer becomes your reputation.

The dealer agreement must nail down: who verifies what, who holds money, who signs the sale
agreement, who handles disputes, and whose brand is on the listing.

---

## Fee flow

| Fee | Paid by | When | Who holds it |
| --- | --- | --- | --- |
| Success fee (3–5%) | Seller | On completion, invoiced separately | SheDrive's own account, after the deal |
| Inspection | Buyer or seller, disclosed upfront | At booking | Inspector |
| Attorney fee | Split or buyer, disclosed upfront | At mandate | Attorney |
| Escrow/trust fee | Buyer, disclosed | At funding | Attorney |
| Finance referral | **Not taken at launch** | — | — |
| Warranty / insurance | Buyer, optional | At sale | FSP-licensed partner |

Never net the success fee out of the trust payout. That would put SheDrive in the flow of client
money and blur the agent/dealer line. Invoice it.

---

## Edge cases the mandate must cover

- **Dispute opened:** release frozen; funds stay in trust until resolution or court order.
- **Buyer fails to pay:** matter lapses; seller may relist; no penalty unless terms say so.
- **Seller withdraws after funding:** full refund to buyer, minus disclosed costs.
- **Finance falls away after approval:** deal returns to a cash route or cancels.
- **Vehicle found encumbered at transfer:** release blocked; bank settlement required.
- **Death or insolvency of a party:** attorney follows the mandate and legal process; SheDrive
  steps out of the money.
- **Attorney firm changes or closes:** a second firm is nominated in the mandate; funds follow the
  client instruction, not the platform's.
- **Sanctions hit after funding:** freeze, report, do not release.

---

## What the code implements

| Concern | Where |
| --- | --- |
| Allowed deal edges | `src/domain/deal.ts` → `DEAL_TRANSITIONS` |
| Gate per state | `src/domain/deal.ts` → `GATE_FOR_STATE` |
| Release requirements | `src/domain/gates.ts` → `RELEASE_FUNDS` |
| Attorney adapter | `src/server/adapters/escrow.ts` |
| Bank adapter | `src/server/adapters/finance.ts` |
| Gate context from live data | `src/server/services/deals.ts` → `buildGateContext` |

The UI is not the security boundary. Every transition is re-checked on the server, and the API
returns the missing requirements rather than a generic failure.
