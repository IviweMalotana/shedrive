import { notFound } from "next/navigation";

type LegalDoc = { title: string; intro: string; sections: Array<{ h: string; p: string[] }> };

const DOCS: Record<string, LegalDoc> = {
  terms: {
    title: "Terms of use",
    intro:
      "Last updated: December 2026. These terms govern your use of the SheDrive marketplace. By creating an account or using the service, you agree to them.",
    sections: [
      {
        h: "1. What SheDrive is",
        p: [
          "SheDrive is a marketplace and verification service. We introduce buyers and sellers, coordinate verification and inspection, and facilitate a transaction. We are not the seller of the vehicle, not a dealer, not a credit provider and not a financial services provider.",
          "Ownership of the vehicle passes directly between the seller and the buyer. Payment is held by an independent attorney's trust account or paid by a partner bank. SheDrive does not hold client money.",
        ],
      },
      {
        h: "2. Women-only membership",
        p: [
          "Membership is limited to women. This is an empowerment measure intended to advance a group that has historically been disadvantaged in vehicle ownership and finance. Verification is proportionate and the minimum data necessary is retained.",
          "If you believe you have been excluded unfairly, use the complaints process. Complaints about unfair discrimination may also be taken to an Equality Court.",
        ],
      },
      {
        h: "3. Verification is not a warranty",
        p: [
          "A verified badge means we performed the checks described at the time of verification. It is not a warranty of mechanical condition, roadworthiness beyond the certificate, or future performance.",
          "The independent inspection report and the roadworthy certificate are the authoritative condition documents. Read them.",
        ],
      },
      {
        h: "4. Prohibited conduct",
        p: [
          "No cash deals, no off-platform payment requests, no third-party payments, no misrepresentation of ownership, mileage or finance status, and no attempts to move a deal off-platform to avoid verification.",
          "Accounts that attempt these are suspended and, where appropriate, reported to the authorities.",
        ],
      },
      {
        h: "5. Fees",
        p: [
          "A seller success fee is payable on completion. Inspection and attorney fees are disclosed before they are incurred. Finance referral is not conditional on taking any particular product.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy notice (POPIA)",
    intro:
      "Last updated: December 2026. This notice explains how SheDrive collects and processes personal information in accordance with the Protection of Personal Information Act 4 of 2013 (POPIA).",
    sections: [
      {
        h: "1. What we collect",
        p: [
          "Identity and contact details, verification results, vehicle and registration data, bank account confirmation (never your full banking credentials), device and fraud signals, and transaction records.",
          "We do not store your raw ID number after verification. We store a verification result and a cryptographic hash.",
        ],
      },
      {
        h: "2. Why we process it",
        p: [
          "To verify identity and membership, to prevent fraud and money laundering, to coordinate the sale, to meet legal record-keeping duties, and to resolve disputes.",
          "Where we rely on consent, you can withdraw it. Where we rely on a legal obligation (for example FICA records), we must keep the record for the prescribed period.",
        ],
      },
      {
        h: "3. Who we share it with",
        p: [
          "Identity and vehicle-data providers, the independent inspector, the escrow attorney, partner banks (only with your consent per application), and regulators where legally required.",
        ],
      },
      {
        h: "4. Your rights",
        p: [
          "Access, correction, deletion (subject to legal retention), objection to processing, and complaint to the Information Regulator.",
        ],
      },
      {
        h: "5. Security",
        p: [
          "Encryption in transit and at rest, least-privilege access, maker-checker on money-adjacent actions, and an append-only audit log.",
        ],
      },
    ],
  },
  complaints: {
    title: "Complaints and disputes",
    intro:
      "We aim to resolve every complaint fairly and within clear timeframes. If something goes wrong, here is how to raise it and what to expect.",
    sections: [
      {
        h: "1. Raise it in the deal room",
        p: [
          "Open a dispute on the deal. This freezes escrow release immediately. Include photographs, messages and the inspection report.",
        ],
      },
      {
        h: "2. Trust & Safety review",
        p: [
          "We acknowledge within one business day and aim to resolve within ten business days. The decision, the evidence considered and the reviewer are recorded in the audit log.",
        ],
      },
      {
        h: "3. Attorney escalation",
        p: [
          "If the dispute concerns the escrow or the sale agreement, the escrow attorney handles it under the mandate. Funds remain in trust until resolution or a court order.",
        ],
      },
      {
        h: "4. External escalation",
        p: [
          "Consumer Goods and Services Ombud (CGSO) for consumer complaints. Equality Court for unfair discrimination. Information Regulator for POPIA complaints. SAPS for suspected fraud.",
        ],
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(DOCS).map((slug) => ({ slug }));
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = DOCS[slug];
  if (!doc) notFound();

  return (
    <div className="narrow section">
      <p className="eyebrow">Legal</p>
      <h1 style={{ fontSize: "2.4rem" }}>{doc.title}</h1>
      <p className="muted">{doc.intro}</p>
      <div className="divider" />
      {doc.sections.map((s) => (
        <section key={s.h} style={{ marginBottom: 26 }}>
          <h2 style={{ fontSize: "1.25rem", marginBottom: 8 }}>{s.h}</h2>
          {s.p.map((para) => (
            <p key={para} className="muted">
              {para}
            </p>
          ))}
        </section>
      ))}
      <p className="small muted">
        Questions about this policy? Email{" "}
        <a href="mailto:legal@shedrive.co.za" style={{ textDecoration: "underline" }}>
          legal@shedrive.co.za
        </a>
        .
      </p>
    </div>
  );
}
