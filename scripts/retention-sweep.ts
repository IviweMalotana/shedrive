/**
 * Daily retention sweep. Run from cron or a scheduler.
 *   npm run retention:sweep -- --dry-run
 *   npm run retention:sweep
 */
import { sweepRetention } from "../src/server/storage/retentionJob";

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const result = await sweepRetention(new Date(), dryRun);
  console.log(JSON.stringify({ ...result, at: new Date().toISOString() }, null, 2));
  if (result.errors.length > 0) process.exitCode = 2;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
