CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NULL,
  name TEXT NOT NULL,
  domain TEXT NOT NULL,
  icp_fit INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX accounts_tenant_domain_idx ON accounts (tenant_id, domain);

CREATE TABLE contacts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NULL,
  account_id TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX contacts_tenant_email_idx ON contacts (tenant_id, email);

CREATE TABLE deals (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NULL,
  account_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  value NUMERIC NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX deals_tenant_stage_idx ON deals (tenant_id, stage);

CREATE TABLE evidence (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NULL,
  claim TEXT NOT NULL,
  source_url TEXT NOT NULL,
  artifact_ref TEXT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX evidence_tenant_claim_idx ON evidence (tenant_id, claim);

CREATE TABLE briefs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NULL,
  account_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  claims TEXT NOT NULL,
  provider TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  cost NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX briefs_tenant_account_idx ON briefs (tenant_id, account_id);

CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NULL,
  idempotency_key TEXT NOT NULL,
  kind TEXT NOT NULL,
  status TEXT NOT NULL,
  dry_run INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NULL
);
CREATE INDEX tasks_tenant_key_idx ON tasks (tenant_id, idempotency_key);

CREATE TABLE agent_runs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NULL,
  task_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  model TEXT NULL,
  prompt_version TEXT NULL,
  cost NUMERIC NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX agent_runs_tenant_task_idx ON agent_runs (tenant_id, task_id);

CREATE TABLE suppressions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NULL,
  email TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX suppressions_tenant_email_idx ON suppressions (tenant_id, email);

CREATE TABLE audit_log (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NULL,
  actor_type TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX audit_log_tenant_created_idx ON audit_log (tenant_id, created_at);
