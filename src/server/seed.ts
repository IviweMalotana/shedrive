import type {
  AuditEvent,
  BankAccount,
  Deal,
  Dispute,
  DocumentRecord,
  Listing,
  Offer,
  RiskAssessment,
  User,
  Vehicle,
  VehicleHistory,
} from "@/domain/types";
import type { EscrowMatter, FinanceApplication } from "@/domain/integrations";
import type { Db } from "@/server/repo/types";
import { assessRisk, evaluateRules, type RiskContext } from "@/domain/risk";
import { appendAudit } from "./audit";

const NOW = "2026-12-13T08:00:00.000Z";
const day = 86_400_000;
const ago = (days: number) => new Date(Date.parse(NOW) - days * day).toISOString();

function history(overrides: Partial<VehicleHistory> = {}): VehicleHistory {
  return {
    provider: "mock-vehicle-data",
    checkedAt: ago(3),
    vinMatch: true,
    engineNumberMatch: true,
    stolen: false,
    writeOff: false,
    encumbrance: false,
    odometerRollback: false,
    previousOwners: 1,
    notes: ["Mock history report"],
    ...overrides,
  };
}

export function buildSeed(): Db {
  const users: User[] = [
    {
      id: "usr_thandi",
      displayName: "Thandi Mokoena",
      email: "thandi@example.co.za",
      phone: "+27820000001",
      role: "SELLER",
      status: "ACTIVE",
      trustTier: 4,
      identityVerifiedAt: ago(120),
      genderVerifiedAt: ago(120),
      popiaConsentAt: ago(121),
      sanctionsClearAt: ago(120),
      createdAt: ago(240),
    },
    {
      id: "usr_lerato",
      displayName: "Lerato Dlamini",
      email: "lerato@example.co.za",
      phone: "+27820000002",
      role: "BUYER",
      status: "ACTIVE",
      trustTier: 4,
      identityVerifiedAt: ago(60),
      genderVerifiedAt: ago(60),
      popiaConsentAt: ago(61),
      sanctionsClearAt: ago(60),
      createdAt: ago(90),
    },
    {
      id: "usr_nomsa",
      displayName: "Nomsa Khumalo",
      email: "nomsa@example.co.za",
      phone: "+27820000003",
      role: "BOTH",
      status: "ACTIVE",
      trustTier: 3,
      identityVerifiedAt: ago(45),
      genderVerifiedAt: ago(45),
      popiaConsentAt: ago(46),
      sanctionsClearAt: ago(45),
      createdAt: ago(80),
    },
    {
      id: "usr_sipho",
      displayName: "Sipho Nkosi",
      email: "sipho@example.co.za",
      phone: "+27820000004",
      role: "SELLER",
      status: "SUSPENDED",
      trustTier: 1,
      identityVerifiedAt: ago(2),
      genderVerifiedAt: ago(2),
      popiaConsentAt: ago(2),
      createdAt: ago(2),
    },
    {
      id: "usr_admin",
      displayName: "Trust & Safety",
      email: "trust@example.co.za",
      phone: "+27820000005",
      role: "ADMIN",
      status: "ACTIVE",
      trustTier: 4,
      createdAt: ago(365),
    },
  ];

  const bankAccounts: BankAccount[] = [
    {
      id: "ba_thandi",
      userId: "usr_thandi",
      bankName: "Capitec",
      accountLast4: "4821",
      accountHolderName: "T Mokoena",
      verificationStatus: "VERIFIED",
      verifiedAt: ago(118),
    },
    {
      id: "ba_lerato",
      userId: "usr_lerato",
      bankName: "FNB",
      accountLast4: "9012",
      accountHolderName: "L Dlamini",
      verificationStatus: "VERIFIED",
      verifiedAt: ago(59),
    },
    {
      id: "ba_nomsa",
      userId: "usr_nomsa",
      bankName: "Nedbank",
      accountLast4: "3344",
      accountHolderName: "N Khumalo",
      verificationStatus: "VERIFIED",
      verifiedAt: ago(44),
    },
    {
      id: "ba_sipho",
      userId: "usr_sipho",
      bankName: "Unknown",
      accountLast4: "0000",
      accountHolderName: "S Nkosi",
      verificationStatus: "FAILED",
    },
  ];

  const vehicles: Vehicle[] = [
    {
      id: "veh_polo",
      vin: "WVWZZZ1KZAW123456",
      engineNumber: "CLP123456",
      make: "BMW",
      model: "1 Series",
      variant: "118i M Sport",
      year: 2019,
      mileageKm: 62_400,
      registrationNumber: "CA 123 456",
      province: "Western Cape",
      registeredOwnerName: "Thandi Mokoena",
      financeStatus: "CLEAR",
      history: history(),
      inspection: {
        id: "insp_polo",
        vehicleId: "veh_polo",
        type: "PHYSICAL",
        inspector: "AA Inspection (Cape Town)",
        score: 88,
        roadworthy: true,
        findings: ["Minor stone chips on bonnet", "Tyres 60% remaining"],
        completedAt: ago(4),
      },
      photos: ["/cars/car-polo.jpg"],
      marketValueCents: 19_500_000,
    },
    {
      id: "veh_fortuner",
      vin: "AHTFR22GXFINANCE01",
      engineNumber: "2GD987654",
      make: "Land Rover",
      model: "Range Rover Evoque",
      variant: "D180 R-Dynamic",
      year: 2021,
      mileageKm: 84_200,
      registrationNumber: "GP 765 432",
      province: "Gauteng",
      registeredOwnerName: "Nomsa Khumalo",
      financeStatus: "FINANCED",
      settlementLetterVerified: true,
      history: history({ encumbrance: true, previousOwners: 1 }),
      inspection: {
        id: "insp_fortuner",
        vehicleId: "veh_fortuner",
        type: "PHYSICAL",
        inspector: "Dekra (Midrand)",
        score: 92,
        roadworthy: true,
        findings: ["Full service history", "Tow bar fitted"],
        completedAt: ago(6),
      },
      photos: ["/cars/car-fortuner.jpg"],
      marketValueCents: 58_000_000,
    },
    {
      id: "veh_bmw",
      vin: "WBA8E9G50GNT12345",
      engineNumber: "B48B200A",
      make: "Mercedes-Benz",
      model: "C-Class",
      variant: "C200 AMG Line",
      year: 2018,
      mileageKm: 96_800,
      registrationNumber: "CA 998 112",
      province: "Western Cape",
      registeredOwnerName: "Thandi Mokoena",
      financeStatus: "CLEAR",
      history: history({ previousOwners: 2 }),
      inspection: {
        id: "insp_bmw",
        vehicleId: "veh_bmw",
        type: "PHYSICAL",
        inspector: "AA Inspection (Cape Town)",
        score: 81,
        roadworthy: true,
        findings: ["Front brake pads at 30%", "Small scratch on rear bumper"],
        completedAt: ago(2),
      },
      photos: ["/cars/car-bmw.jpg"],
      marketValueCents: 26_000_000,
    },
    {
      id: "veh_haval",
      vin: "LGWEF4A50MH123456",
      engineNumber: "GW4B15A7788",
      make: "Dodge",
      model: "Viper",
      variant: "SRT 8.4 V10",
      year: 2016,
      mileageKm: 38_100,
      registrationNumber: "GP 441 220",
      province: "Gauteng",
      registeredOwnerName: "Nomsa Khumalo",
      financeStatus: "CLEAR",
      history: history(),
      inspection: {
        id: "insp_haval",
        vehicleId: "veh_haval",
        type: "PHYSICAL",
        inspector: "Dekra (Midrand)",
        score: 90,
        roadworthy: true,
        findings: ["Balance of factory warranty"],
        completedAt: ago(5),
      },
      photos: ["/cars/car-sport.jpg"],
      marketValueCents: 34_500_000,
    },
    {
      id: "veh_ranger",
      vin: "AFAPXXMJ2PJ123456",
      engineNumber: "WLAT123456",
      make: "Ford",
      model: "Ranger",
      variant: "2.2 TDCi XLS",
      year: 2017,
      mileageKm: 171_300,
      registrationNumber: "NW 220 889",
      province: "North West",
      registeredOwnerName: "Thandi Mokoena",
      financeStatus: "CLEAR",
      history: history({ previousOwners: 3, notes: ["Inspection outstanding"] }),
      photos: ["/cars/car-ranger.jpg"],
      marketValueCents: 45_000_000,
    },
    {
      id: "veh_swift",
      vin: "JS2ZC43S0STOLEN77",
      engineNumber: "K12M000111",
      make: "Mercedes-Benz",
      model: "CLA",
      variant: "CLA 200",
      year: 2020,
      mileageKm: 55_000,
      registrationNumber: "GP 000 111",
      province: "Gauteng",
      registeredOwnerName: "Sipho Nkosi",
      financeStatus: "UNKNOWN",
      history: history({ stolen: true, notes: ["Stolen flag from SAPS feed"] }),
      photos: ["/cars/car-swift.jpg"],
      marketValueCents: 17_000_000,
    },
  ];

  const listings: Listing[] = [
    {
      id: "lst_polo",
      vehicleId: "veh_polo",
      sellerId: "usr_thandi",
      askPriceCents: 18_990_000,
      description:
        "Reliable daily driver, full service history, two keys. Selling because I am upgrading.",
      status: "LIVE",
      createdAt: ago(7),
      publishedAt: ago(7),
      riskAssessmentId: "risk_lst_polo",
    },
    {
      id: "lst_fortuner",
      vehicleId: "veh_fortuner",
      sellerId: "usr_nomsa",
      askPriceCents: 54_900_000,
      description:
        "Family 4x4 in excellent condition. Finance settlement letter on file with the bank.",
      status: "LIVE",
      createdAt: ago(6),
      publishedAt: ago(6),
      riskAssessmentId: "risk_lst_fortuner",
    },
    {
      id: "lst_bmw",
      vehicleId: "veh_bmw",
      sellerId: "usr_thandi",
      askPriceCents: 24_950_000,
      description: "M Sport trim, sunroof, recently serviced at an authorised dealer.",
      status: "LIVE",
      createdAt: ago(4),
      publishedAt: ago(4),
      riskAssessmentId: "risk_lst_bmw",
    },
    {
      id: "lst_haval",
      vehicleId: "veh_haval",
      sellerId: "usr_nomsa",
      askPriceCents: 32_990_000,
      description: "Low mileage, factory warranty until 2027, one owner from new.",
      status: "LIVE",
      createdAt: ago(3),
      publishedAt: ago(3),
      riskAssessmentId: "risk_lst_haval",
    },
    {
      id: "lst_ranger",
      vehicleId: "veh_ranger",
      sellerId: "usr_thandi",
      askPriceCents: 38_900_000,
      description: "Workhorse bakkie, new tyres. Inspection still to be booked.",
      status: "PENDING_REVIEW",
      createdAt: ago(1),
      riskAssessmentId: "risk_lst_ranger",
    },
    {
      id: "lst_swift",
      vehicleId: "veh_swift",
      sellerId: "usr_sipho",
      askPriceCents: 14_900_000,
      description: "Urgent sale. Price negotiable. Contact me on WhatsApp only.",
      status: "BLOCKED",
      createdAt: ago(1),
      riskAssessmentId: "risk_lst_swift",
    },
  ];

  const offers: Offer[] = [
    {
      id: "off_polo_1",
      listingId: "lst_polo",
      buyerId: "usr_lerato",
      amountCents: 18_500_000,
      status: "ACCEPTED",
      createdAt: ago(2),
    },
  ];

  const deals: Deal[] = [
    {
      id: "deal_polo",
      listingId: "lst_polo",
      buyerId: "usr_lerato",
      sellerId: "usr_thandi",
      agreedPriceCents: 18_500_000,
      paymentRoute: "ATTORNEY_TRUST",
      state: "HANDOVER_CONFIRMED",
      escrowMatterId: "TRUST-2026-0001",
      escrowStatus: "FUNDS_IN_TRUST",
      agreementDocumentId: "doc_agreement_polo",
      inspectionId: "insp_polo",
      transferRef: "NATIS-DEMO-0001",
      handoverAt: ago(8),
      fundsSecuredAt: ago(10),
      createdAt: ago(2),
      history: [
        {
          at: ago(2),
          from: null,
          to: "OFFER_ACCEPTED",
          actorId: "usr_lerato",
          actorRole: "BUYER",
          note: "Offer of R185 000 accepted",
        },
        {
          at: ago(2),
          from: "OFFER_ACCEPTED",
          to: "BUYER_VERIFIED",
          actorId: "SYSTEM",
          actorRole: "SYSTEM",
          note: "Buyer KYC and sanctions screening cleared",
        },
        {
          at: ago(2),
          from: "BUYER_VERIFIED",
          to: "SALE_AGREEMENT_SIGNED",
          actorId: "usr_lerato",
          actorRole: "BUYER",
          note: "Sale agreement e-signed by both parties",
        },
        {
          at: ago(1),
          from: "SALE_AGREEMENT_SIGNED",
          to: "INSPECTION_PASSED",
          actorId: "SYSTEM",
          actorRole: "SYSTEM",
          note: "AA inspection 88/100, roadworthy issued",
        },
        {
          at: ago(1),
          from: "INSPECTION_PASSED",
          to: "FUNDS_SECURED",
          actorId: "ATTORNEY",
          actorRole: "ATTORNEY",
          note: "R185 000 cleared into Mokoena & Partners trust account",
        },
        {
          at: ago(9),
          from: "FUNDS_SECURED",
          to: "TRANSFER_LODGED",
          actorId: "SYSTEM",
          actorRole: "SYSTEM",
          note: "Change of ownership lodged, ref NATIS-DEMO-0001",
        },
        {
          at: ago(8),
          from: "TRANSFER_LODGED",
          to: "HANDOVER_CONFIRMED",
          actorId: "usr_lerato",
          actorRole: "BUYER",
          note: "Keys and documents handed over at Cape Town Central police station",
        },
      ],
    },
  ];

  const disputes: Dispute[] = [];

  const documents: DocumentRecord[] = [
    {
      id: "doc_rc1_polo",
      ownerType: "VEHICLE",
      ownerId: "veh_polo",
      type: "RC1",
      storageKey: "veh_polo/rc1.pdf",
      sha256: "seed",
      status: "VERIFIED",
      uploadedAt: ago(7),
      reviewedAt: ago(7),
      reviewedBy: "usr_admin",
    },
    {
      id: "doc_rw_polo",
      ownerType: "VEHICLE",
      ownerId: "veh_polo",
      type: "ROADWORTHY",
      storageKey: "veh_polo/roadworthy.pdf",
      sha256: "seed",
      status: "VERIFIED",
      uploadedAt: ago(5),
      reviewedAt: ago(5),
      reviewedBy: "usr_admin",
    },
    {
      id: "doc_agreement_polo",
      ownerType: "DEAL",
      ownerId: "deal_polo",
      type: "SALE_AGREEMENT",
      storageKey: "deal_polo/agreement.pdf",
      sha256: "seed",
      status: "VERIFIED",
      uploadedAt: ago(2),
      reviewedAt: ago(2),
      reviewedBy: "usr_admin",
    },
    {
      id: "doc_settle_fortuner",
      ownerType: "VEHICLE",
      ownerId: "veh_fortuner",
      type: "FINANCE_SETTLEMENT",
      storageKey: "veh_fortuner/settlement.pdf",
      sha256: "seed",
      status: "VERIFIED",
      uploadedAt: ago(6),
      reviewedAt: ago(6),
      reviewedBy: "usr_admin",
    },
  ];

  // -------------------------------------------------------------------------
  // Risk assessments
  // -------------------------------------------------------------------------

  const userById = new Map(users.map((u) => [u.id, u]));
  const vehicleById = new Map(vehicles.map((v) => [v.id, v]));

  const riskAssessments: RiskAssessment[] = [];

  for (const listing of listings) {
    const seller = userById.get(listing.sellerId);
    const vehicle = vehicleById.get(listing.vehicleId);
    if (!seller || !vehicle) continue;

    const ctx: RiskContext = {
      now: NOW,
      user: {
        id: seller.id,
        status: seller.status,
        livenessPassed: Boolean(seller.identityVerifiedAt),
        idNameMatches: true,
        bankNameMatches: bankAccounts.some(
          (b) => b.userId === seller.id && b.verificationStatus === "VERIFIED",
        ),
        accountAgeHours: Math.max(
          1,
          Math.round((Date.parse(NOW) - Date.parse(seller.createdAt)) / 3_600_000),
        ),
        listingsLast24h: listings.filter(
          (l) => l.sellerId === seller.id && Date.parse(l.createdAt) > Date.parse(NOW) - day,
        ).length,
      },
      vehicle: {
        vinMatch: vehicle.history.vinMatch,
        engineNumberMatch: vehicle.history.engineNumberMatch,
        stolen: vehicle.history.stolen,
        writeOff: vehicle.history.writeOff,
        encumbrance: vehicle.history.encumbrance,
        settlementLetterVerified: vehicle.settlementLetterVerified,
        odometerRollback: vehicle.history.odometerRollback,
        registeredOwnerName: vehicle.registeredOwnerName,
        sellerName: seller.displayName,
        inspectionCompleted: Boolean(vehicle.inspection),
        marketPriceCents: vehicle.marketValueCents,
        askPriceCents: listing.askPriceCents,
      },
    };

    const assessment = assessRisk({
      id: `risk_${listing.id}`,
      subjectType: "LISTING",
      subjectId: listing.id,
      signals: evaluateRules(ctx),
      now: NOW,
    });
    riskAssessments.push(assessment);
  }

  riskAssessments.push(
    assessRisk({
      id: "risk_usr_sipho",
      subjectType: "USER",
      subjectId: "usr_sipho",
      signals: evaluateRules({
        now: NOW,
        user: {
          id: "usr_sipho",
          status: "SUSPENDED",
          livenessPassed: true,
          duplicateIdentity: false,
          onSanctionsList: false,
        },
      }),
      now: NOW,
    }),
  );

  const escrowMatters: EscrowMatter[] = [
    {
      matterId: "TRUST-2026-0001",
      dealId: "deal_polo",
      attorneyFirm: "Mokoena & Partners Attorneys",
      lpcNumber: "LPC-2024-01873",
      trustAccountRef: "TRUST-ACC-6204-8817",
      status: "FUNDS_IN_TRUST",
      conditions: [
        "Cleared funds received into the firm's trust account",
        "Sale agreement signed by both parties",
        "Roadworthy certificate and inspection report on file",
        "Change of ownership lodged with the licensing authority",
        "Handover confirmed by buyer and seller",
        "7-day dispute window elapsed",
      ],
      createdAt: ago(2),
      fundsReceivedAt: ago(1),
    },
  ];

  const financeApplications: FinanceApplication[] = [];

  const audit: AuditEvent[] = [];
  appendAudit(
    audit,
    {
      actorId: "usr_thandi",
      actorRole: "SELLER",
      action: "LISTING_PUBLISHED",
      entityType: "LISTING",
      entityId: "lst_polo",
    },
    ago(7),
  );
  appendAudit(
    audit,
    {
      actorId: "SYSTEM",
      actorRole: "SYSTEM",
      action: "KYC_VERIFIED",
      entityType: "USER",
      entityId: "usr_thandi",
    },
    ago(120),
  );
  appendAudit(
    audit,
    {
      actorId: "ATTORNEY",
      actorRole: "ATTORNEY",
      action: "FUNDS_RECEIVED_IN_TRUST",
      entityType: "DEAL",
      entityId: "deal_polo",
      metadata: { amountCents: 18_500_000, matterId: "TRUST-2026-0001" },
    },
    ago(1),
  );

  return {
    users,
    bankAccounts,
    vehicles,
    listings,
    offers,
    deals,
    disputes,
    documents,
    riskAssessments,
    audit,
    escrowMatters,
    financeApplications,
    sessions: [],
    otpChallenges: [],
    passkeyCredentials: [],
    webauthnChallenges: [],
  };
}
