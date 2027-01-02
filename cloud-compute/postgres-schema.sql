-- GANTRY AI World compute control-plane schema.
-- Apply only to a dedicated isolated compute-control database.
-- Do not run against Personal AI or AI World product databases.

CREATE TABLE IF NOT EXISTS compute_workers (
  worker_id TEXT PRIMARY KEY,
  pool TEXT NOT NULL CHECK (pool IN ('cpu','gpu','tpu','mixed')),
  capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  labels JSONB NOT NULL DEFAULT '{}'::jsonb,
  capacity JSONB NOT NULL,
  available JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active','expired','disabled')),
  token_hash CHAR(64),
  token_issued_at TIMESTAMPTZ,
  token_revoked_at TIMESTAMPTZ,
  last_heartbeat_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS compute_jobs (
  job_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  required_capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  resource_request JSONB NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('critical','high','normal','batch')),
  shard_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('queued','assigned','succeeded','failed','cancelled')),
  worker_id TEXT REFERENCES compute_workers(worker_id),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts INTEGER NOT NULL DEFAULT 2 CHECK (max_attempts BETWEEN 1 AND 5),
  lease_expires_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  assigned_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS compute_jobs_dispatch_idx
  ON compute_jobs (priority, created_at) WHERE status = 'queued';
CREATE INDEX IF NOT EXISTS compute_jobs_worker_lease_idx
  ON compute_jobs (worker_id, lease_expires_at) WHERE status = 'assigned';
CREATE INDEX IF NOT EXISTS compute_workers_heartbeat_idx
  ON compute_workers (last_heartbeat_at) WHERE status = 'active';
