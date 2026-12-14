# Legal brief for counsel

**To:** [Attorney firm]
**From:** SheDrive (working title)
**Date:** 13 December 2026
**Re:** Structuring opinion — women-only marketplace, escrow, and finance referrals

---

## 1. Purpose

SheDrive is building a marketplace that lets women in South Africa buy and sell used cars with
verification, independent inspection, and a controlled payment process. Before we take a live
transaction we need written advice on four structural questions. This brief sets out the facts, the
proposed model, and the specific questions. We are not asking for a general survey of the law; we
need actionable answers we can implement.

Please treat this as a request for a formal opinion, not a casual view.

---

## 2. The proposed model in one page

1. **Membership is limited to women.** Verification uses a South African ID number, a liveness
   check and a selfie match. We store a verification result and a hash, not the raw ID number.
2. **Sellers** are verified (identity, proof of address, bank account in the same name) and must be
   the registered owner on the NaTIS RC1, or sell through a dealer of record.
3. **Vehicles** are history-checked (VIN, engine number, stolen, write-off, finance encumbrance,
   mileage) and physically inspected by an independent third party. A roadworthy certificate is
   required before a listing goes live.
4. **SheDrive does not hold money.** On a cash deal the buyer pays into an independent attorney's
   trust account under a tri-partite mandate. On a financed deal a registered bank pays the seller
   on transfer. SheDrive invoices a success fee to the seller after completion.
5. **SheDrive does not lend and does not advise on credit.** It introduces buyers to partner banks
   and takes no commission from the bank at launch.
6. **SheDrive does not take ownership or possession of vehicles**, does not set the price, and does
   not hold the RC1. The sale agreement is between buyer and seller (or the dealer of record).
7. **Handover** happens at an approved location (partner dealership, police station, or a designated
   safe zone) with identity re-verification.

---

## 3. Question 1 — Women-only membership

### Facts

- The platform will refuse membership to men.
- The rationale is that women are under-represented in vehicle ownership and finance and face
  elevated personal-safety risk in private vehicle transactions. Men have multiple large,
  well-established alternatives (AutoTrader, Cars.co.za, WeBuyCars, Facebook Marketplace).
- Verification is proportionate: ID, liveness, selfie. No invasive questions.
- There is an internal appeals process, and complaints can go to the Equality Court.

### What we need

1. Is the model defensible under **Equality Act s14(1)** as a measure protecting or advancing a
   group disadvantaged by unfair discrimination, read with **CPA s8**?
2. What must we document to discharge the burden? Please give us a checklist.
3. Does it matter that the company is (or will be) women-owned? Would that change the analysis?
4. Are there words or practices we should avoid in marketing and terms (for example calling it a
   "club", or framing it as "safe spaces") that would weaken or strengthen the position?
5. What is the practical exposure if a man complains — Equality Court, NCC, both? What is the
   likely remedy?
6. Should we offer any adjacent access (for example, a man can accompany a member as a support
   person, or a dealer-of-record can be male-owned) without undermining the model?

**Our assumption:** the model is defensible but not risk-free, and the opinion will recommend a
documented s14 rationale plus an appeals path. Please confirm or correct.

---

## 4. Question 2 — Agent or dealer (FICA and CPA)

### Facts

- SheDrive never buys the vehicle, never takes possession, never holds the RC1, and does not set
  the price.
- It verifies, coordinates inspection, hosts the listing, and introduces the parties.
- It charges the seller a success fee.
- On financed deals, an accredited dealer of record may be the seller of record.
- Vehicles transact at well above R100 000.

### What we need

1. On these facts, is SheDrive a **"motor vehicle dealer"** for the purposes of FICA Schedule 1
   item 20 (high-value goods dealer), or an agent/intermediary outside that definition?
2. Does the answer change if SheDrive:
   - (a) coordinates the handover;
   - (b) stores the RC1 temporarily;
   - (c) offers a "we sell it for you" concierge service;
   - (d) buys a car for stock?
3. If we are an accountable institution, what is the minimum viable RMCP and registration sequence,
   and how long does goAML registration take?
4. If we are **not** an accountable institution, does **FIC Act s29** still require us to report
   suspicion? What should our procedure say?
5. Does the **Second-Hand Goods Act 6 of 2009** require registration for a platform that never
   takes possession? If yes, which authority and what records?
6. Under the **CPA**, who is the "supplier" on a dealer-of-record deal, and who carries the
   product liability?
7. What language should the terms use to establish disclosed agency without looking like a device
   to avoid liability?

**Our assumption:** we are an introducer/agent, not a dealer, provided we never take possession or
title. We need the line drawn precisely, including the concierge service.

---

## 5. Question 3 — Attorney trust escrow

### Facts

- We propose a tri-partite mandate with a commercial attorney firm.
- The firm is instructed on the sale: it reviews/prepares the sale agreement, performs FICA CDD,
  holds the purchase price in trust, releases on conditions, and attends to the change of ownership.
- Release conditions: cleared funds, signed agreement, roadworthy and inspection on file,
  ownership lodged, handover confirmed, seven-day dispute window, no dispute or legal hold.
- SheDrive is not a party to the sale and never touches the money.

### What we need

1. Does this structure comply with the **Legal Practice Act 28 of 2014** and the LPC rules on trust
   money, particularly the requirement that the firm be instructed on a matter?
2. Can the firm act as neutral escrow agent for both parties under a joint mandate, or does it need
   to act for one side?
3. What happens if the firm's trust account is frozen, the firm closes, or the matter becomes
   contentious? How should the mandate provide for substitution?
4. Is the seven-day dispute window enforceable, and how should release be documented to protect the
   firm and the parties?
5. What are the firm's FICA obligations, and can it rely on SheDrive's KYC? (We assume no.)
6. Please review the mandate outline in `docs/attorney-escrow-mandate.md` and mark it up.

---

## 6. Question 4 — Finance referral and fees

### Facts

- SheDrive will introduce buyers to registered banks. The bank does its own affordability and KYC
  and pays the seller on transfer.
- SheDrive charges the **seller** a success fee. It does not charge the bank, and does not recommend
  a particular credit product.
- Later we may want a bank referral fee and a dealer-of-record arrangement.

### What we need

1. Does a seller success fee (not linked to credit) fall outside the **NCA** definition of credit
   intermediary?
2. If we later accept a bank referral fee, does that make us a credit intermediary requiring **NCR
   registration**? What is the registration process and timeline?
3. Does displaying a comparison of finance options, without recommendation, trigger **FAIS**?
4. If we add warranty or insurance products through a licensed FSP, what is the cleanest structure
   (referral vs juristic representative)?
5. Are there disclosure requirements for referral fees under the CPA or FAIS?

**Our assumption:** no lending, no advice, no bank commission at launch; a seller success fee is a
platform service fee. We need this confirmed in writing, and a clear trigger for when registration
becomes necessary.

---

## 7. Documents enclosed

1. `docs/compliance-register.md` — our working register.
2. `docs/anti-scam.md` — controls and decision model.
3. `docs/escrow-flow.md` — cash, financed and dealer-of-record flows.
4. `docs/attorney-escrow-mandate.md` — mandate outline for mark-up.
5. Draft terms, privacy notice and complaints process.
6. Company registration and shareholder details (to follow).

---

## 8. What we need back

| # | Deliverable | Needed by |
| --- | --- | --- |
| 1 | Written opinion on Q1 (women-only) with documentation checklist | Before any marketing |
| 2 | Written opinion on Q2 (agent/dealer/FICA/Second-Hand Goods) | Before first listing |
| 3 | Marked-up escrow mandate + trust account confirmation | Before first deal |
| 4 | Written opinion on Q3 (trust account compliance) | Before first deal |
| 5 | Written opinion on Q4 (fees, NCA, FAIS) | Before finance referral goes live |
| 6 | Any recommended changes to terms, privacy and complaints | Before launch |

Please flag anything in the model that you would refuse to sign off, and say why. We would rather
redesign now than unwind later.

---

## 9. Budget and engagement

Please provide a fee estimate and a proposed split between (a) the structural opinion, (b) the
mandate and template review, and (c) ongoing retainer. If you are not able to advise on one of the
four questions, please say so and refer us.

---

*This brief is a request for advice. It is not itself legal advice and does not create an
attorney-client relationship until engagement terms are agreed.*
