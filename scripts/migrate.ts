import { PgSql } from "../src/server/repo/pgSql";
import { SCHEMA_SQL } from "../src/server/repo/schema";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }
  const sql = new PgSql(url);
  await sql.query(SCHEMA_SQL);
  await sql.close();
  console.log("Migration 001_entities applied.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
