export type SqlTemplate = {
  id: string
  name: string
  script: string
}

export type SqlFinding = {
  id: string
  line: number
  severity: 'high' | 'medium' | 'low'
  title: string
  tip: string
}

export type SqlDialect = 'PostgreSQL' | 'SQLite' | 'MySQL' | 'SQL Server'

export type SqlBuilderOptions = {
  dialect: SqlDialect
  transaction: boolean
  ifNotExists: boolean
}

export const SQL_TEMPLATES: SqlTemplate[] = [
  {
    id: 'schema',
    name: 'EV telemetry schema',
    script: `CREATE TABLE ev_telemetry (
  id BIGSERIAL PRIMARY KEY,
  pack_id TEXT NOT NULL,
  voltage NUMERIC(8, 2) NOT NULL CHECK (voltage > 0),
  state_of_charge NUMERIC(5, 4) NOT NULL CHECK (state_of_charge >= 0 AND state_of_charge <= 1),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX ev_telemetry_pack_recorded_idx
  ON ev_telemetry (pack_id, recorded_at DESC);
`,
  },
  {
    id: 'ideas',
    name: 'Team ideas schema',
    script: `CREATE TABLE team_ideas (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('New', 'Under Review', 'Approved for Research', 'Archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX team_ideas_status_idx ON team_ideas (status);
`,
  },
  {
    id: 'select',
    name: 'Parameterized SELECT',
    script: `SELECT t.pack_id, t.voltage, t.state_of_charge, t.recorded_at
FROM ev_telemetry AS t
JOIN pack_registry AS p ON p.pack_id = t.pack_id
WHERE t.pack_id = $1
GROUP BY t.pack_id, t.voltage, t.state_of_charge, t.recorded_at
ORDER BY t.recorded_at DESC;
`,
  },
  {
    id: 'cte',
    name: 'CTE and window',
    script: `WITH ranked AS (
  SELECT
    pack_id,
    state_of_charge,
    recorded_at,
    ROW_NUMBER() OVER (PARTITION BY pack_id ORDER BY recorded_at DESC) AS reading_rank
  FROM ev_telemetry
)
SELECT pack_id, state_of_charge, recorded_at
FROM ranked
WHERE reading_rank = 1;
`,
  },
  {
    id: 'migration',
    name: 'Safe migration',
    script: `BEGIN;

ALTER TABLE ev_telemetry
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'sample';

COMMIT;
-- Use ROLLBACK; instead of COMMIT; if the migration check fails.
`,
  },
  {
    id: 'write',
    name: 'Bound INSERT and UPDATE',
    script: `INSERT INTO ev_telemetry (pack_id, voltage, state_of_charge)
VALUES ($1, $2, $3);

UPDATE ev_telemetry
SET state_of_charge = $2
WHERE pack_id = $1
  AND recorded_at = $3;
`,
  },
  {
    id: 'audit',
    name: 'Audit log sketch',
    script: `CREATE TABLE audit_log (
  id BIGSERIAL PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX audit_log_created_idx ON audit_log (created_at DESC);
`,
  },
]

export const SQL_CHEATSHEET = [
  { title: 'SELECT and JOIN', body: 'Name the columns you need. JOIN related tables on a key, and filter with WHERE.' },
  { title: 'Aggregates', body: 'COUNT, SUM, AVG, MIN, and MAX summarize rows. GROUP BY lists the columns that stay unaggregated.' },
  { title: 'CTE', body: 'WITH ranked AS (...) names a temporary result for the following SELECT.' },
  { title: 'Window functions', body: 'ROW_NUMBER() OVER (PARTITION BY pack_id ORDER BY recorded_at DESC) ranks rows without collapsing them.' },
  { title: 'Indexes', body: 'Index columns used in WHERE and JOIN. An index speeds reads and adds write cost.' },
  { title: 'Transactions and ACID', body: 'BEGIN starts a transaction. COMMIT keeps the changes. ROLLBACK undoes them. ACID means atomic, consistent, isolated, and durable.' },
  { title: 'PostgreSQL', body: 'Uses $1 parameters, BIGSERIAL, TIMESTAMPTZ, and ADD COLUMN IF NOT EXISTS.' },
  { title: 'MySQL', body: 'Often uses ? parameters and AUTO_INCREMENT. IF NOT EXISTS support depends on the statement and version.' },
  { title: 'SQLite', body: 'A local file database. It uses ? parameters and has a smaller ALTER TABLE feature set.' },
  { title: 'SQL Server', body: 'Uses @name parameters, IDENTITY, and DATETIME2. TOP is common where other dialects use LIMIT.' },
]

function lineNumber(script: string, index: number): number {
  return script.slice(0, index).split('\n').length
}

function statementHasWhere(script: string, keyword: RegExp): boolean {
  const match = keyword.exec(script)
  if (!match || match.index === undefined) return true
  const rest = script.slice(match.index)
  const end = rest.search(/;/)
  const statement = end === -1 ? rest : rest.slice(0, end)
  return /\bWHERE\b/i.test(statement)
}

export function checkSqlScript(script: string): SqlFinding[] {
  const findings: SqlFinding[] = []
  const rules: { id: string; severity: SqlFinding['severity']; title: string; tip: string; pattern: RegExp }[] = [
    { id: 'drop', severity: 'high', title: 'DROP TABLE, DROP DATABASE, or TRUNCATE', tip: 'These statements destroy data. Take a backup, use a transaction, and confirm the target before running them on your own database.', pattern: /\b(?:DROP\s+(?:TABLE|DATABASE)|TRUNCATE)\b/i },
    { id: 'select-star', severity: 'low', title: 'SELECT *', tip: 'Select an explicit column list so the query stays stable when the table changes.', pattern: /\bSELECT\s+\*/i },
    { id: 'grant', severity: 'high', title: 'GRANT ALL', tip: 'GRANT ALL gives broad privileges. Grant only the permissions the account needs.', pattern: /\bGRANT\s+ALL\b/i },
    { id: 'concat', severity: 'high', title: 'String-concatenated query', tip: 'Do not build SQL by joining strings or interpolating values. Use bound parameters such as $1 or ?.', pattern: /(?:SELECT|INSERT|UPDATE|DELETE)[\s\S]{0,80}(?:'\s*\+|"\s*\+|\$\{|\+\s*['"])/i },
    { id: 'union', severity: 'medium', title: 'UNION query', tip: 'UNION is valid SQL, but untrusted text joined into a UNION query is a common injection pattern. Keep UNION queries parameterized.', pattern: /\bUNION\b/i },
    { id: 'password', severity: 'medium', title: 'Plaintext password column', tip: 'Do not store a plaintext password column. Store password_hash with Argon2id.', pattern: /\bpassword\b(?!_hash)/i },
    { id: 'secret', severity: 'high', title: 'Hardcoded credential', tip: 'Remove passwords and connection secrets from the SQL draft. Keep credentials outside the query text.', pattern: /(password|pwd|secret)\s*=\s*'[^']{4,}'/i },
  ]

  for (const rule of rules) {
    const match = rule.pattern.exec(script)
    if (!match || match.index === undefined) continue
    findings.push({
      id: rule.id,
      line: lineNumber(script, match.index),
      severity: rule.severity,
      title: rule.title,
      tip: rule.tip,
    })
  }

  if (/\bDELETE\s+FROM\b/i.test(script) && !statementHasWhere(script, /\bDELETE\s+FROM\b/i)) {
    const index = script.search(/\bDELETE\s+FROM\b/i)
    findings.push({
      id: 'delete-where',
      line: lineNumber(script, Math.max(0, index)),
      severity: 'high',
      title: 'DELETE without WHERE',
      tip: 'DELETE FROM without WHERE removes every row. Add a WHERE clause, and run it inside a transaction after a backup.',
    })
  }

  if (/\bUPDATE\b/i.test(script) && !statementHasWhere(script, /\bUPDATE\b/i)) {
    const index = script.search(/\bUPDATE\b/i)
    findings.push({
      id: 'update-where',
      line: lineNumber(script, Math.max(0, index)),
      severity: 'high',
      title: 'UPDATE without WHERE',
      tip: 'UPDATE without WHERE changes every row. Add a WHERE clause and use bound parameters.',
    })
  }

  return findings
}

export function applySqlBuilder(script: string, options: SqlBuilderOptions): string {
  let next = script.trimEnd() + '\n'
  const hint = `-- Dialect: ${options.dialect}\n`
  if (/^-- Dialect:.*$/m.test(next)) next = next.replace(/^-- Dialect:.*$/m, hint.trimEnd())
  else next = hint + next
  if (options.ifNotExists) {
    next = next.replace(/\bCREATE TABLE\s+(?!IF NOT EXISTS)/gi, 'CREATE TABLE IF NOT EXISTS ')
    next = next.replace(/\bCREATE INDEX\s+(?!IF NOT EXISTS)/gi, 'CREATE INDEX IF NOT EXISTS ')
  }
  if (options.transaction && !/\bBEGIN\s*;/i.test(next)) {
    next = `BEGIN;\n\n${next}\nCOMMIT;\n`
  }
  return next
}
