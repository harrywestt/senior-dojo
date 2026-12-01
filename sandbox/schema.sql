-- Senior Dojo SQL sandbox (SQLite dialect; lessons call out where Postgres differs).
-- A small multi-tenant compliance domain, deliberately messy: NULL owners, users who never
-- logged in, a tenant with no data, the same email in two tenants, controls with no evidence.

CREATE TABLE tenants (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL,
  plan        TEXT NOT NULL CHECK (plan IN ('starter','growth','enterprise')),
  region      TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

CREATE TABLE users (
  id             INTEGER PRIMARY KEY,
  tenant_id      INTEGER NOT NULL REFERENCES tenants(id),
  email          TEXT NOT NULL,
  full_name      TEXT NOT NULL,
  role           TEXT NOT NULL CHECK (role IN ('admin','member','auditor')),
  manager_id     INTEGER REFERENCES users(id),        -- self-reference: org chart (recursive CTEs)
  created_at     TEXT NOT NULL,
  last_login_at  TEXT,                                -- NULL = never logged in
  UNIQUE (tenant_id, email)
);

CREATE TABLE frameworks (
  id    INTEGER PRIMARY KEY,
  code  TEXT NOT NULL UNIQUE,
  name  TEXT NOT NULL
);

CREATE TABLE controls (
  id          INTEGER PRIMARY KEY,
  tenant_id   INTEGER NOT NULL REFERENCES tenants(id),
  ref         TEXT NOT NULL,
  title       TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('implemented','in_progress','not_started')),
  owner_id    INTEGER REFERENCES users(id),           -- NULL = unowned
  updated_at  TEXT NOT NULL
);

-- many-to-many: a control can satisfy requirements in several frameworks
CREATE TABLE control_frameworks (
  control_id    INTEGER NOT NULL REFERENCES controls(id),
  framework_id  INTEGER NOT NULL REFERENCES frameworks(id),
  PRIMARY KEY (control_id, framework_id)
);

CREATE TABLE evidence (
  id           INTEGER PRIMARY KEY,
  tenant_id    INTEGER NOT NULL REFERENCES tenants(id),
  control_id   INTEGER NOT NULL REFERENCES controls(id),
  kind         TEXT NOT NULL CHECK (kind IN ('document','integration','manual')),
  title        TEXT NOT NULL,
  uploaded_by  INTEGER NOT NULL REFERENCES users(id),
  uploaded_at  TEXT NOT NULL,
  expires_at   TEXT                                    -- NULL = never expires
);

CREATE TABLE risks (
  id          INTEGER PRIMARY KEY,
  tenant_id   INTEGER NOT NULL REFERENCES tenants(id),
  title       TEXT NOT NULL,
  likelihood  INTEGER NOT NULL CHECK (likelihood BETWEEN 1 AND 5),
  impact      INTEGER NOT NULL CHECK (impact BETWEEN 1 AND 5),
  status      TEXT NOT NULL CHECK (status IN ('open','mitigated','accepted','closed')),
  owner_id    INTEGER REFERENCES users(id),
  raised_at   TEXT NOT NULL,
  closed_at   TEXT
);

-- no indexes beyond PKs on purpose: the indexing lesson adds them and compares EXPLAIN QUERY PLAN
CREATE TABLE audit_log (
  id         INTEGER PRIMARY KEY,
  tenant_id  INTEGER NOT NULL,
  user_id    INTEGER NOT NULL,
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  INTEGER NOT NULL,
  at         TEXT NOT NULL
);
