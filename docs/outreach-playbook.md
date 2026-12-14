# Outreach playbook

Who to call, in what order, what to ask for, and what to say. Use this with
`docs/legal-brief.md` (the formal instruction pack) and `docs/compliance-register.md` (the working
register).

The goal of every call is the same: **turn an assumption into a written answer or a scoped quote.**
Do not let a friendly call end without a next step and a date.

---

## 1. Before you dial

Have these five things ready to send within ten minutes of the call ending:

1. **This repo's `docs/legal-brief.md`** — for any lawyer.
2. **A one-page model summary** — the seven bullets at the top of the legal brief. Paste them into
   the body of an email so nobody has to open an attachment to understand you.
3. **The money flow** — `docs/escrow-flow.md`, especially the "SheDrive never holds money" line.
4. **The anti-scam one-pager** — the control matrix from `docs/anti-scam.md`, trimmed to one page.
5. **Your numbers** — expected deals per month in year one, average car price, target fee. Without
   these, every quote will be wrong.

Also decide, before you call, **who you are in the conversation**: a founder building a platform,
not a dealer, not a lender, not a financial adviser. Say it that way.

---

## 2. Priority order

| # | Who | Why now | Lead time | Output you need |
| --- | --- | --- | --- | --- |
| 1 | Commercial attorney | The four structural opinions gate everything | 2–4 weeks | Written opinion |
| 2 | Attorney firm for escrow | Trust account + mandate | 1–2 weeks | Signed mandate, trust confirmation |
| 3 | Insurance broker | PI/cyber/crime cover is a bank prerequisite | 1–2 weeks | Quotes + limits |
| 4 | Bank vehicle finance | Finance is the growth engine | 4–8 weeks | Accreditation pack / dealer-of-record terms |
| 5 | Vehicle data bureau | No listing without a history report | 1–3 weeks | Contract, API docs, sandbox |
| 6 | KYC provider | Women-only gate + FICA | 1–2 weeks | Sandbox keys, DPA, pricing |
| 7 | Inspection partner | "Verified vehicle" is the product | 1–2 weeks | Rate card, SLA, coverage |
| 8 | FICA compliance consultant | Only if you are an accountable institution | 2–4 weeks | RMCP, goAML registration |
| 9 | Accountant / CIPC / SARS | Company, VAT, payroll | 1 week | Registration status |
| 10 | Funder (NEF/SEFA/ESD) | Runway | 8–12 weeks | Application pack |

Do 1–3 in parallel. Do not wait for the legal opinion before talking to banks and bureaus — but do
not sign anything that depends on the opinion.

---

## 3. Commercial attorney — the four opinions

You are buying a **scoped written opinion**, not an hourly relationship yet.

### What to ask for

1. A fixed fee for the four questions in `docs/legal-brief.md`.
2. A named author and their admission year.
3. A view on **whether they have done platform/marketplace work before** (ask for one example, not
   a client name).
4. Confirmation they can cover **FICA, NCA/FAIS and Equality Act** or will bring in counsel who
   can. If they can't, ask them to prime a second firm rather than pretend.
5. A short call to walk through the model before they quote.

### Opening script

> "Hi, I'm building a women-only marketplace for buying and selling used cars in South Africa. We
> never take ownership of the car, never hold the buyer's money, and never lend. The money sits in
> an attorney's trust account or is paid by a bank. I need a written opinion on four structural
> points before we take a live transaction: the women-only model under the Equality Act, whether
> we're a dealer or an agent for FICA, the trust account structure, and whether our seller fee
> makes us a credit intermediary. Do you have someone who does marketplace and financial
> regulatory work, and can you quote a fixed fee for a scoped opinion?"

### What good sounds like

- They ask about **who holds the money** and **who owns the car** in the first five minutes.
- They distinguish **agent vs dealer** without being prompted.
- They ask for the flow diagram and the fee model.
- They give a **scope, a fee and a date**.
- They say "I'd want to see the mandate" rather than "that's fine".

### Red flags

- "You don't need to worry about FICA." (Ask why, in writing.)
- A quote with no scope.
- They won't put the advice in writing.
- They conflate the platform with a dealer or a lender.
- They promise the women-only model is "definitely fine" before reading anything.

### Email template

> Subject: Scoped opinion — women-only car marketplace (agent, escrow, finance referral)
>
> Hi [Name],
>
> Following our call, here is the model in one page and a formal brief with four questions.
>
> Short version: we are a marketplace. We verify sellers and vehicles, an independent attorney
> holds the buyer's money in trust, and a partner bank finances the deal. We never take title,
> never hold client money, never lend and never advise on credit. We charge the seller a success
> fee.
>
> We need: (1) the women-only model under Equality Act s14 / CPA s8; (2) whether we are a "dealer"
> for FICA and the Second-Hand Goods Act; (3) whether the trust mandate complies with the Legal
> Practice Act; (4) whether the seller fee is a credit intermediary fee under the NCA.
>
> Could you confirm scope, fixed fee and estimated delivery date? Happy to do a 30-minute walk-
> through first.
>
> Attached: legal brief, money flow, anti-scam summary.
>
> Thanks,
> [Name]

### Ask for in writing

- The opinion itself, addressed to the company.
- A documentation checklist for the women-only defence.
- The exact wording they want in the terms about agency and verification.
- A trigger list: "register with the NCR when X happens".

---

## 4. Attorney firm for escrow

This can be the same firm as #3, but check for conflict: the firm advising the platform should not
also be the neutral escrow agent if that creates a conflict. Many platforms use two firms.

### What to ask for

1. Do you operate a **trust account** and can you hold third-party sale proceeds under a tri-
   partite mandate?
2. What is your **LPC number** and trust account reference? (You will put this on the site.)
3. Will you do your **own FICA CDD** on buyer and seller, independent of ours?
4. What is the **fee per matter**, who pays it, and what are the disbursements?
5. Can you handle the **change of ownership** or coordinate it?
6. What is your **release turnaround** once conditions are met — same day, next day?
7. What happens on a **dispute** — do you freeze, mediate, or require a court order?
8. Can you provide a **template mandate** for us to review, or mark up ours?
9. What is your **substitution/continuity** plan if the firm or the relationship ends?

### Opening script

> "We're building a car marketplace where the buyer's money goes into an independent attorney's
> trust account, not to us. The firm would be instructed on the sale: review the agreement, do
> FICA on both parties, hold the price, release on conditions, and coordinate the change of
> ownership. We never touch the funds. Do you do this kind of escrow work, and can you send me
> your standard mandate and fee schedule?"

### What good sounds like

- They immediately understand "instructed on the matter" and don't offer a bare holding service.
- They have done vehicle or asset sale escrows before.
- They are clear about what they will **not** do (e.g. warrant the car, act for both sides in a
  dispute).
- They give a per-matter fee and a release SLA.

### Red flags

- "We'll just hold it in our business account." (Never.)
- No LPC number or evasive about trust audit.
- Willing to release on a screenshot or a WhatsApp instruction.
- No written mandate.

### Ask for in writing

- Trust account confirmation letter.
- Signed mandate and fee schedule.
- Release conditions and SLA.
- Named contact and escalation path.

---

## 5. Insurance broker

Ask for a broker who writes **fintech/marketplace** and **motor trade** risks, not a personal-lines
broker.

### Cover to request

| Cover | Why | Indicative limit to discuss |
| --- | --- | --- |
| Professional indemnity | Your "verified" badge creates reliance | R5m–R10m |
| Cyber / privacy liability | POPIA breach, ransomware | R5m–R10m |
| Crime / fidelity | Insider theft, social engineering | R2m–R5m |
| Public liability | Handover events, safe zones | R5m |
| Motor trader's / road risk | If you ever drive or store a car | Per vehicle |
| Directors' & officers' | If you raise money | R5m+ |

### Opening script

> "I run a verified car marketplace. We don't own stock and don't hold money, but we do verify
> sellers and vehicles and we coordinate handovers. A bank will want to see professional indemnity
> and cyber cover before they accredit us. Can you quote PI, cyber, crime/fidelity and public
> liability, and tell me what exclusions I should expect around fraud and vehicle title?"

### Ask for in writing

- Quotes with **exclusions** highlighted, not just premiums.
- Confirmation of whether **fraud and social engineering** are covered.
- Whether the policy responds to **regulatory investigation** costs.
- The claims notification timeline.

---

## 6. Bank vehicle finance

Target one bank first. Ask for the **accreditation or originator pack**, not a general sales
meeting.

### What to ask for

1. Do you finance **private-sale** vehicles, and under what conditions?
2. What is your **dealer accreditation** process, and what does it require (dealer code, PI cover,
   FICA process, complaints)?
3. Is there a **dealer-of-record** model where an accredited dealer is the seller of record and we
   introduce?
4. What is your **referral/originator** arrangement, and does it require NCR registration as a
   credit intermediary?
5. What **KYC and affordability** do you do, and what do you need from us?
6. What is your **payout process** — do you settle existing finance and pay the balance on
   transfer?
7. What are your **loss rates and decline reasons** for this segment?
8. Is there a **women-focused** product or an ESD/SME angle we can plug into?

### Opening script

> "We run a verified marketplace for women buying and selling used cars. We don't lend and don't
> want to. We want a bank partner who finances the buyer and pays the seller on transfer. Before I
> go further: do you finance private sales, and is there an accreditation or dealer-of-record route
> for a platform like ours? I'd like the pack and a named contact."

### What good sounds like

- They ask about **FICA, PI cover and complaints** early.
- They explain **private sale vs dealer sale** clearly.
- They can describe the **payout on transfer** mechanics.
- They are honest that private-sale finance is harder and slower.

### Red flags

- "Just send us leads and we'll pay you a commission." (NCR/FAIS issue — slow down.)
- No interest in your KYC or fraud controls.
- Verbal promises about approval rates.

### Ask for in writing

- Accreditation requirements checklist.
- Payout and settlement process.
- Referral fee terms (and whether they require intermediary registration).
- Named contact and SLA.

---

## 7. Vehicle data bureau

Call **TransUnion Auto**, **Lightstone** and **CheckSure**. Ask for the same six things so you can
compare.

### What to ask for

1. A **sample report** for a VIN and a registration number.
2. **API documentation** and whether there is a sandbox.
3. The fields: VIN/engine match, stolen, write-off, finance encumbrance, odometer, previous owners,
   market value.
4. **Pricing** per lookup and minimum monthly spend.
5. **Turnaround** and uptime/SLA.
6. **Contract terms** — can you resell the report to a buyer, or only use it internally?

### Opening script

> "I'm building a verified car marketplace. We need a bureau feed for VIN and registration checks:
> stolen, write-off, finance encumbrance, mileage and market value. Can you send a sample report,
> API docs and per-lookup pricing? I also need to know whether we can show the report to the buyer
> or only use it internally."

### What good sounds like

- They distinguish **encumbrance** from **insurance write-off** clearly.
- They explain **match confidence** and what happens on a partial VIN.
- They can commit to an SLA.

### Red flags

- No sample report.
- "The API is the same as everyone's." (It isn't.)
- No clarity on whether the data may be displayed to consumers.

---

## 8. KYC / identity provider

Call **Smile ID** first (strong African coverage), then **ThisIsMe**, **Yoti** or **SEON**.

### What to ask for

1. **Sandbox keys** and a test ID number set.
2. Whether the product does **ID + selfie/liveness in one call** or two.
3. **South African ID** support and the sex field.
4. **Pricing** per verification and volume tiers.
5. **Data residency** and retention — do you store biometrics, and for how long?
6. A **DPA / operator agreement** under POPIA.
7. **Webhook** signature and retry behaviour.

### Opening script

> "We need South African ID verification with liveness for a women-only marketplace. I want to
> test the sandbox this week: ID number plus selfie, a clear pass/review/fail result, and a webhook.
> Can you send sandbox credentials, pricing, and your POPIA data processing agreement? I also need
> to know whether you store the biometric data and for how long."

### What good sounds like

- They separate **ID verification** from **liveness** honestly.
- They have a **sandbox** and a test plan.
- They can tell you **where data is stored**.
- They have a DPA ready.

### Red flags

- "Liveness is included" without being able to explain the result codes.
- No sandbox.
- Vague on retention.

---

## 9. Inspection partner

Call **AA**, **Dekra** and **SGS**. Ask for a rate card and coverage map.

### What to ask for

1. **Coverage** in your launch metro and turnaround.
2. **Rate card** per inspection and per roadworthy.
3. What the report **covers and excludes** (engine, gearbox, chassis, electronics, tyres).
4. Whether they will do **mobile** inspections at the seller's location.
5. **Indemnity and insurance** — who is liable if they miss a defect?
6. **Report format** — API, PDF, photos.
7. Volume discount.

### Opening script

> "We need independent pre-sale inspections and roadworthy certificates for a verified car
> marketplace. Can you send a rate card, coverage map and a sample report? I also need to know what
> the inspection excludes and who carries liability if something is missed."

### Ask for in writing

- Sample report and rate card.
- Liability/indemnity position.
- SLA and booking process.

---

## 10. FICA compliance consultant (conditional)

Only if the attorney says you are an accountable institution. Ask for a **fixed-scope RMCP build**,
not an open retainer.

### What to ask for

1. Have you built an **RMCP** for a high-value goods dealer or marketplace?
2. Can you handle **goAML registration** and the compliance officer/MLRO roles?
3. What is the **fixed fee** for the RMCP and registration?
4. What **training** and **independent review** do you provide?
5. Can you provide a **s29 reporting procedure** even if we are not an accountable institution?

### Opening script

> "I may be a high-value goods dealer under FICA Schedule 1 because cars sell above R100 000. I
> need a scoped RMCP, goAML registration and a s29 reporting procedure. Have you done this for a
> vehicle marketplace, and what's the fixed fee?"

---

## 11. The rest

| Party | Ask | Output |
| --- | --- | --- |
| **CIPC / accountant** | Company registration, VAT threshold, payroll, B-BBEE affidavit | Statutory pack |
| **Information Regulator** | Information Officer registration | Registration number |
| **NCR** | Only if credit intermediary — registration pack | Registration or written "not required" |
| **FIC** | goAML registration if accountable | Registration |
| **NEF Women Empowerment Fund** | R250k–R75m, women-owned | Application pack |
| **SEFA** | SME finance | Application pack |
| **Bank ESD programmes** | Enterprise & supplier development | Introductions |
| **RMI / NADA / MIOSA** | Industry membership and dispute scheme | Membership terms |
| **Payment provider (later)** | Delayed settlement / split payments for volume | Pricing, contract |

---

## 12. What not to say

- "We'll hold the money in escrow." Say: **an independent attorney's trust account holds it.**
- "We're a dealer" or "we're not a dealer" as a definitive legal conclusion. Say: **"we don't take
  title or possession; we're getting a written opinion on the dealer line."**
- "We can finance it." Say: **"a partner bank finances it; we introduce."**
- "We guarantee the car." Say: **"we verify documents and commission an independent inspection."**
- "We'll pay you a commission for leads" before checking NCR/FAIS. Say: **"we're structuring the
  referral fee carefully and will confirm the regulatory position."**
- "It's like Uber for cars." It isn't, and it makes regulators nervous.

---

## 13. Fee benchmarks (indicative — confirm)

| Item | Range | Notes |
| --- | --- | --- |
| Scoped four-question opinion | R25k–R80k | Fixed fee; ask for a cap |
| Mandate review / mark-up | R8k–R20k | Often bundled |
| Escrow fee per deal | R2 500–R8 000 | Plus disbursements |
| PI + cyber + crime package | R25k–R80k/year | Depends on turnover and limits |
| KYC per verification | R5–R25 | Volume dependent |
| Vehicle history per report | R80–R350 | Volume dependent |
| Inspection | R900–R2 500 | Plus roadworthy |
| RMCP + goAML | R30k–R90k | One-off |
| Accountant monthly | R3k–R10k | Bookkeeping + VAT |

Do not anchor on these. Get three quotes for anything above R20k.

---

## 14. Tracker

Copy this into a sheet. One row per conversation.

| Party | Contact | Date | Ask | Status | Quote | Next step | Due | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Attorney A | | | Four opinions | Called | | Send brief | | |
| Attorney B | | | Escrow mandate | | | | | |
| Broker | | | PI/cyber/crime | | | | | |
| Bank A | | | Accreditation pack | | | | | |
| Bureau A | | | Sample + API | | | | | |
| KYC A | | | Sandbox + DPA | | | | | |
| Inspector A | | | Rate card | | | | | |

Status values: `To call` → `Called` → `Brief sent` → `Quote received` → `Engaged` → `Signed` →
`Declined`.

---

## 15. Weekly cadence

- **Monday:** two new calls from the priority list.
- **Tuesday:** send every promised document within 24 hours.
- **Wednesday:** follow up anything older than five business days.
- **Thursday:** one bank/bureau/KYC technical call.
- **Friday:** update the tracker and the compliance register; flag anything that changes the
  product.

A call without a written next step did not happen.

---

## 16. The one-page email body

Paste this when you don't want to attach anything:

> SheDrive is a women-only marketplace for buying and selling used cars in South Africa.
>
> We verify the seller (ID, liveness, bank account in the same name), verify the vehicle (VIN,
> stolen, write-off, finance encumbrance, mileage, independent inspection and roadworthy), and
> coordinate the sale. We never take title or possession of the car.
>
> We never hold the buyer's money. On a cash deal the buyer pays into an independent attorney's
> trust account under a tri-partite mandate. On a financed deal a partner bank pays the seller on
> transfer. We charge the seller a success fee after completion. We do not lend and do not advise
> on credit.
>
> We are seeking: [the specific ask].
>
> Company: [name, registration number], [city]. Contact: [name, phone, email].
