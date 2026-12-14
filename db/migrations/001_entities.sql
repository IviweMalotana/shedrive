-- ---------------------------------------------------------------------------
-- Phase 1 persistence: Postgres as an entity store.
--
-- Each row is an aggregate with a JSONB payload. This keeps the migration
-- small and lets the domain stay pure. The normalised target is in
-- prisma/schema.prisma; normalise table-by-table as query workloads justify.
--
-- Run with: npm run db:migrate
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS entities (
  kind       text        NOT NULL,
  id         text        NOT NULL,
  data       jsonb       NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, id)
);

CREATE INDEX IF NOT EXISTS entities_kind_idx ON entities (kind);

-- Optional query helpers for the future.
CREATE INDEX IF NOT EXISTS entities_kind_updated_idx ON entities (kind, updated_at DESC);

CREATE TABLE IF NOT EXISTS audit_events (
  seq  bigserial   PRIMARY KEY,
  id   text        NOT NULL UNIQUE,
  at   timestamptz NOT NULL,
  data jsonb       NOT NULL
);

CREATE INDEX IF NOT EXISTS audit_events_at_idx ON audit_events (at DESC);

-- Guard: audit entries are append-only.
CREATE OR REPLACE FUNCTION reject_audit_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_events is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS audit_events_no_update ON audit_events;
CREATE TRIGGER audit_events_no_update
  BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION reject_audit_mutation();
