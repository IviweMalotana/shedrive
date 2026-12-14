# Attorney escrow mandate — outline

> Template outline for discussion with a South African commercial attorney. Not a draft agreement
> and not legal advice. The firm must confirm that the structure complies with the Legal Practice
> Act 28 of 2014 and the LPC rules on trust money before it is used.

---

## Why a mandate, not a "please hold this"

An attorney may only hold trust money **in connection with a matter on which the firm is
instructed**. A bare "hold our escrow" request is not a matter. The mandate therefore appoints the
firm to act on the **sale transaction**: prepare/review the sale agreement, receive and hold the
purchase price in trust, release on conditions, and attend to the change-of-ownership paperwork.

---

## Parties

1. **Seller** — registered owner (or dealer of record).
2. **Buyer** — the purchaser.
3. **Attorney firm** — [firm name], LPC number [●], trust account [●].
4. **SheDrive** — platform and introducer, not a party to the sale and not a custodian of funds.

The attorney acts as **neutral escrow agent** under a joint mandate. Where a conflict arises, the
firm acts in accordance with the mandate and, failing agreement, retains the funds pending
resolution or a court order.

---

## 1. Appointment and scope

1.1 The parties appoint the firm to act on the sale of the vehicle described in Schedule A.

1.2 The firm will:

- (a) receive and hold the purchase price in its trust account;
- (b) review or prepare the sale agreement;
- (c) verify the parties' identity under FICA;
- (d) release funds strictly in terms of clause 4;
- (e) attend to or coordinate the change of ownership;
- (f) keep records for the prescribed period.

1.3 The firm does not warrant the vehicle, the seller's title, or the platform's verification.

---

## 2. Purchase price and payment

2.1 Amount: R[●] (the "Escrow Amount").

2.2 The buyer pays by EFT into the firm's trust account. **No cash.** No payment to the seller or
to SheDrive.

2.3 The firm confirms receipt in writing (and via the platform webhook) only once funds have
**cleared**.

2.4 A proof of payment, screenshot or bank-stamped deposit slip is not confirmation of cleared
funds.

2.5 Interest on trust funds accrues in accordance with the Legal Practice Act and the firm's trust
account rules.

---

## 3. Conditions precedent to release

The firm may release only when **all** of the following are satisfied:

- (a) the Escrow Amount has cleared in the trust account;
- (b) the sale agreement is signed by both parties;
- (c) a valid roadworthy certificate and the independent inspection report are on file;
- (d) the change of ownership has been lodged with the licensing authority and the firm has the
  lodgement reference;
- (e) handover has been confirmed in writing by both parties at an approved location;
- (f) the seven-day dispute window has elapsed;
- (g) no dispute is open and no legal hold, sanctions match or court order applies;
- (h) the firm's FICA CDD is complete and satisfactory.

---

## 4. Release and payment

4.1 On satisfaction, the firm pays the seller (or, where a finance agreement is registered, settles
the bank first and pays the balance to the seller).

4.2 Payment is made only to an account in the **seller's verified legal name**, confirmed
independently. A last-minute change of beneficiary requires a 24-hour cooling period and a
call-back to a verified number.

4.3 The firm issues a release statement to both parties and to the platform.

---

## 5. Disputes

5.1 Either party may notify a dispute in writing (and via the platform), specifying the grounds.

5.2 On notice, the firm **freezes** the funds. No release until:

- (a) both parties instruct release in writing; or
- (b) the firm's internal dispute process resolves it; or
- (c) a court order or settlement agreement is produced.

5.3 The firm may require the parties to mediate before litigation.

5.4 The firm may deduct its fees and disbursements from the Escrow Amount where the mandate
permits.

---

## 6. Refund and cancellation

6.1 If the sale fails before transfer, the firm refunds the buyer in full, less any fees expressly
allocated to the buyer in Schedule B.

6.2 If the seller withdraws after funding, the buyer is refunded in full and the seller bears the
attorney and inspection costs, unless the mandate says otherwise.

6.3 If finance falls away, the parties may convert to a cash deal within [●] days or cancel.

---

## 7. Fees

7.1 Attorney fee: R[●] / [●]% (Schedule B).

7.2 Trust account charges: [●].

7.3 Who pays: [buyer / split / seller].

7.4 No fee is contingent on the platform's success fee.

---

## 8. FICA and POPIA

8.1 The firm performs its own CDD on the parties, independent of the platform's KYC.

8.2 The firm reports suspicious transactions as required by the FIC Act and does not tip off.

8.3 Personal information is processed in terms of POPIA, retained for the prescribed period, and
shared only as necessary for the transaction or as required by law.

---

## 9. Liability

9.1 The firm is liable for its own negligence and for trust money in its custody, subject to the
Legal Practitioners Fidelity Fund and professional indemnity cover.

9.2 The firm is not liable for the vehicle's condition, the seller's title, or the platform's
verification.

9.3 SheDrive is not liable for the firm's conduct and is not a party to the sale.

---

## 10. Termination and substitution

10.1 The mandate ends on completion, refund, or written cancellation by both parties.

10.2 If the firm can no longer act, the parties appoint a substitute firm and the funds follow the
clients' written instruction — not the platform's.

10.3 Clauses on records, FICA and liability survive termination.

---

## 11. Governing law

South African law. Jurisdiction: [Magistrates' Court / High Court division].

---

## Schedule A — Vehicle and parties

| Field | Value |
| --- | --- |
| Make / model / year | |
| VIN | |
| Engine number | |
| Registration number | |
| Seller name and ID | |
| Buyer name and ID | |
| Purchase price | |
| Payment route | Attorney trust / bank finance |
| Inspection report ref | |
| Roadworthy ref | |

## Schedule B — Fees

| Item | Amount | Paid by |
| --- | --- | --- |
| Sale agreement / conveyancing-style fee | | |
| Trust account fee | | |
| Ownership transfer | | |
| Disbursements | | |

## Schedule C — Approved handover locations

- Partner dealership: [●]
- SAPS station: [●]
- SheDrive safe zone: [●]

---

## Operational note for the platform

The platform should store, per deal:

- signed mandate (hash + storage key);
- attorney confirmation of cleared funds;
- inspection report and roadworthy;
- lodgement reference;
- handover confirmation from both parties;
- release statement;
- dispute record, if any.

These are the "evidence pack". A deal without a complete pack is not defensible.
