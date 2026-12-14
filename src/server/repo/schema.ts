/**
 * Schema for the Phase 1 entity store. Mirrors db/migrations/001_entities.sql.
 * Kept in TypeScript so the app can initialise without filesystem access.
 */
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS entities (
  kind       text        NOT NULL,
  id         text        NOT NULL,
  data       jsonb       NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, id)
);

CREATE INDEX IF NOT EXISTS entities_kind_idx ON entities (kind);
CREATE INDEX IF NOT EXISTS entities_kind_updated_idx ON entities (kind, updated_at DESC);

CREATE TABLE IF NOT EXISTS audit_events (
  seq  bigserial   PRIMARY KEY,
  id   text        NOT NULL UNIQUE,
  at   timestamptz NOT NULL,
  data jsonb       NOT NULL
);

CREATE INDEX IF NOT EXISTS audit_events_at_idx ON audit_events (at DESC);

CREATE OR REPLACE FUNCTION reject_audit_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_events is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS audit_events_no_update ON audit_events;
CREATE TRIGGER audit_events_no_update
  BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW EXECUTE FUNCTION reject_audit_mutation();
`;
