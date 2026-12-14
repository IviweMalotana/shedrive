# Compliance register

> General information, not legal advice. Every row marked **opinion** needs a written South African
> attorney opinion before launch. The register is the single place to track that.

---

## 1. The three structural decisions

### 1.1 Women-only membership

**Risk:** CPA s8 prohibits unfairly excluding a person from goods or services on a ground of unfair
discrimination, including gender. The Equality Act s8 does the same. Differential treatment is
*presumed unfair* until the business proves otherwise.

**Defence:** Equality Act s14(1) — measures designed to protect or advance persons disadvantaged by
unfair discrimination are not unfair discrimination. The argument: women are structurally excluded
from vehicle ownership and finance and face elevated safety risk in private car transactions; men
have abundant alternative marketplaces; the measure does not impair dignity.

**What makes it defensible:**

- A written legal opinion specifically on the women-only model.
- A documented rationale with evidence (finance-access data, safety data).
- Proportionate verification (ID + liveness; not invasive).
- A clear appeals/complaints path.
- No degradation of service to anyone — the service simply does not exist for men elsewhere.
- Consistency: the policy is applied uniformly, not ad hoc.

**Do not:** call it a "club" to dodge the CPA. Substance over form.

### 1.2 Agent, not dealer

**Risk:** If SheDrive buys, takes possession, sets the price, holds the RC1, or otherwise behaves
like a dealer, it becomes a motor vehicle dealer and a FICA high-value goods dealer.

**Defence:** Disclosed agency. The seller is the supplier. SheDrive introduces, verifies and
coordinates. The sale agreement names the seller. The dealer-of-record partner is the seller on
financed deals.

**Evidence needed:** terms of use, sale agreement template, mandate, staff scripts, and an
operating procedure that says who may hold documents and when.

### 1.3 Introducer, not credit provider or adviser

**Risk:** NCA credit provider registration threshold is **R0**. Extending credit even once without
registration makes the agreement void (s89). Giving advice on credit or insurance can trigger FAIS.

**Defence:** No lending. No instalment sale by SheDrive. Finance is provided by a registered bank.
No product recommendation. Referral fees structured and, if they amount to intermediary services
for reward, register as a credit intermediary.

**Evidence:** partner agreements, no commission from banks at launch, scripted neutral hand-off.

---

## 2. Register

| # | Law | Trigger | Obligation | Owner | Artefact / evidence | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **FIC Act 38 of 2001** | Motor vehicle dealer receiving ≥ R100 000 per item (Schedule 1 item 20) | Register on goAML, appoint compliance officer/MLRO, RMCP, CDD, sanctions screening, 5-year records, CTR at R49 999.99 cash, STR/SAR within 15 days | Compliance officer | goAML registration, RMCP, CDD file, screening logs, STR register | Opinion: are we a dealer or agent? |
| 2 | **FIC Act s29** | Any business | Report suspicious transactions — applies even if not an accountable institution | MLRO | STR procedure, training log | Implement |
| 3 | **POPIA** | Processing personal information | Information Officer registration, PAIA manual, lawful basis, minimisation, security safeguards, breach notification, cross-border rules, direct-marketing consent | Information Officer | PAIA manual, privacy notice, RoPA, DPIA, breach playbook | Implement |
| 4 | **National Credit Act 34 of 2005** | Any credit agreement; credit intermediary for reward | Do not lend; if lending, register (threshold R0); if intermediary, register; affordability, reckless-lending rules | Legal | Partner agreements, no-lending policy | Avoided by design |
| 5 | **FAIS Act 37 of 2002** | Advice or intermediary service on financial products (credit, insurance, warranty) | FSP licence or juristic representative; disclosures; record of advice | Legal | No-advice policy, partner FSP agreements | Avoided by design |
| 6 | **Consumer Protection Act 68 of 2008** | Supplying goods/services to consumers | No unfair exclusion (s8), plain language, fair terms, cooling-off where applicable, complaints, estimates, refunds | Legal/Ops | T&Cs, complaints policy, fee disclosures | Draft |
| 7 | **ECTA 25 of 2002** | E-commerce and intermediary services | Supplier disclosures, intermediary status, data-message evidence, security | Legal/Eng | Website disclosures, record retention | Draft |
| 8 | **Equality Act 4 of 2000 / Constitution s9** | Women-only membership | Prove fairness; s14 advancement defence; appeals | Legal | Opinion, rationale, complaints log | **Opinion required** |
| 9 | **National Road Traffic Act 93 of 1996** | Vehicle sale and registration | Change of ownership, RC1, roadworthy certificate, licence validity, Natis process | Ops | Transfer SOP, COR records | Implement |
| 10 | **Second-Hand Goods Act 6 of 2009** | Dealing in second-hand goods (used vehicles may be caught) | Registration with SAPS, records of acquisitions/disposals, identification of sellers | Legal/Ops | Dealer registration if applicable | **Opinion required** |
| 11 | **POCA 121 of 1998** | Proceeds of crime | Reporting, record-keeping, no tipping off | MLRO | STR procedure | Implement |
| 12 | **Companies Act 71 of 2008 / tax** | Trading company | CIPC, VAT if turnover > R1m, income tax, UIF/COIDA if staff | Finance | Statutory pack | Implement |
| 13 | **Insurance** | Platform, cyber, crime, PI, motor trader's | Cover the liability the "verified" badge creates | Finance | Policy schedule | Quote |
| 14 | **B-BBEE** | Corporate/bank partnerships | Women-owned status can earn ESD/ procurement points | Finance | Affidavit/certificate | Opportunity |

---

## 3. AML/CFT programme (if FICA applies)

1. **Risk assessment** — products, customers, channels, geography, vehicle types.
2. **RMCP** — written, approved by senior management, reviewed annually.
3. **Customer due diligence** — identify, verify, beneficial owner, source of funds on EDD.
4. **Enhanced due diligence** — PEPs, high-risk jurisdictions, unusual structures, cash-adjacent.
5. **Sanctions screening** — UN, EU, OFAC, UK, SA targeted lists; screen at onboarding and before
   payout; rescreen on list updates.
6. **Transaction monitoring** — velocity, structuring, price anomalies, third-party payers.
7. **Reporting** — STR/SAR via goAML; CTR for cash ≥ R49 999.99; no tipping off.
8. **Record keeping** — five years, retrievable, immutable where possible.
9. **Training** — onboarding and annual, with attendance records.
10. **Independent review** — annual, documented.

If the platform is **not** an accountable institution, items 1–9 are still good practice and item 7
(s29 suspicion reporting) still applies. Do not assume "not a dealer" means "no AML obligations".

---

## 4. POPIA implementation checklist

- [ ] Information Officer registered with the Information Regulator.
- [ ] PAIA manual published.
- [ ] Record of Processing Activities (RoPA).
- [ ] Lawful basis recorded per purpose (consent, contract, legal obligation, legitimate interest).
- [ ] Data minimisation: ID numbers tokenised; raw ID not stored post-verification.
- [ ] Consent capture with timestamp and version.
- [ ] Retention schedule (FICA 5 years; dispute/litigation hold).
- [ ] Security safeguards: encryption, access control, logging, pen-test.
- [ ] Operator agreements with all processors (KYC, cloud, comms).
- [ ] Cross-border transfer assessment (s72) for offshore SaaS.
- [ ] Breach response plan and 72-hour notification readiness.
- [ ] Data subject request workflow (access, correction, deletion).
- [ ] Direct marketing consent and opt-out.
- [ ] DPIA for fraud scoring and biometric verification.

---

## 5. Questions for the attorney

1. Is the women-only model defensible under Equality Act s14, and what must we document?
2. On these facts, are we a "dealer" or an "agent" for FICA and CPA purposes?
3. Does the Second-Hand Goods Act require registration for a platform that never takes possession?
4. Is the seller success fee a credit intermediary fee if a bank finances the deal?
5. Does the attorney trust mandate comply with the Legal Practice Act and LPC rules?
6. Who is the "supplier" under the CPA on a dealer-of-record deal?
7. What must the sale agreement say about voetstoots, disclosures and inspection reliance?
8. What is our s29 reporting obligation if we are not an accountable institution?
9. How should we handle a sanctions hit on a deal already in trust?
10. What insurance limits would a bank partner expect?

---

## 6. Launch gate

Do not take a live transaction until:

- [ ] Attorney opinion on 1.1, 1.2 and 1.3 is in writing.
- [ ] FICA position confirmed and, if required, goAML registration complete.
- [ ] POPIA Information Officer registered and privacy notice live.
- [ ] Attorney firm contracted, mandate signed, trust account confirmed.
- [ ] At least one bank/dealer-of-record path tested end-to-end.
- [ ] PI, cyber and crime insurance bound.
- [ ] Complaints and dispute process published.
- [ ] Trust & Safety staffing and SLAs in place.
