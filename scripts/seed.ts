/**
 * Prints a summary of the seed and verifies the audit chain.
 * The real store is in-memory; this is a smoke test, not a database seeder.
 */
import { buildSeed } from "../src/server/seed";
import { verifyAuditChain } from "../src/server/audit";

const db = buildSeed();

console.log("SheDrive seed");
console.log("-------------");
console.log(`users:            ${db.users.length}`);
console.log(`vehicles:         ${db.vehicles.length}`);
console.log(`listings:         ${db.listings.length}`);
console.log(`live listings:    ${db.listings.filter((l) => l.status === "LIVE").length}`);
console.log(`deals:            ${db.deals.length}`);
console.log(`risk assessments: ${db.riskAssessments.length}`);
console.log(`blocked:          ${db.riskAssessments.filter((r) => r.decision === "BLOCK").length}`);
console.log(`audit events:     ${db.audit.length}`);
console.log(`audit chain ok:   ${verifyAuditChain(db.audit)}`);

for (const risk of db.riskAssessments) {
  console.log(
    `  ${risk.subjectType.padEnd(7)} ${risk.subjectId.padEnd(16)} ${risk.decision.padEnd(6)} score=${risk.score}`,
  );
}
