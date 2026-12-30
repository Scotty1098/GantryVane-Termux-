const { Worker } = require("worker_threads");
const path = require("path");

const BUFFER_BYTES = 8 * 1024 * 1024;
const QUERY_TIMEOUT_MS = 20000;

function translateSql(sql) {
  let text = String(sql || "").trim();
  if (!text) return { sql: "", skip: true };
  if (/^PRAGMA\s+foreign_keys/i.test(text)) return { sql: "", skip: true };

  const tableInfo = text.match(/^PRAGMA\s+table_info\((\w+)\)/i);
  if (tableInfo) {
    return {
      sql: `SELECT ordinal_position - 1 AS cid, column_name AS name, data_type AS type,
                   CASE WHEN is_nullable = 'NO' THEN 1 ELSE 0 END AS notnull,
                   column_default AS dflt_value,
                   CASE WHEN column_name = 'id' THEN 1 ELSE 0 END AS pk
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = $1
            ORDER BY ordinal_position`,
      params: [tableInfo[1]],
      pragma: true
    };
  }

  text = text.replace(/INTEGER PRIMARY KEY AUTOINCREMENT/gi, "SERIAL PRIMARY KEY");
  text = text.replace(/INSERT OR IGNORE INTO/gi, "INSERT INTO");
  const ignore = /INSERT OR IGNORE INTO/i.test(sql);
  if (ignore && !/ON CONFLICT/i.test(text)) text += " ON CONFLICT DO NOTHING";
  text = text.replace(/last_insert_rowid\(\)/gi, "lastval()");

  let index = 0;
  text = text.replace(/\?/g, () => {
    index += 1;
    return "$" + index;
  });
  return { sql: text, skip: false };
}

function splitStatements(sql) {
  return String(sql || "")
    .split(";")
    .map(part => part.trim())
    .filter(Boolean);
}

function readPayload(lock, sab) {
  const length = Atomics.load(lock, 1);
  return JSON.parse(Buffer.from(new Uint8Array(sab, 8, length)).toString("utf8"));
}

function openPostgres(connectionString) {
  const ssl = /localhost|127\.0\.0\.1/.test(connectionString) ? false : { rejectUnauthorized: false };
  let worker = null;

  function spawnWorker() {
    const readySab = new SharedArrayBuffer(8 + 4096);
    const readyLock = new Int32Array(readySab, 0, 2);
    const next = new Worker(path.join(__dirname, "pg-worker.js"), {
      workerData: { connectionString, ssl, readySab }
    });
    next.on("error", error => {
      console.error("Postgres worker error:", error.message);
    });
    const waited = Atomics.wait(readyLock, 0, 0, QUERY_TIMEOUT_MS);
    if (waited === "timed-out") {
      next.terminate();
      throw new Error("Postgres worker failed to start");
    }
    const payload = readPayload(readyLock, readySab);
    if (!payload.ok) {
      next.terminate();
      throw new Error(payload.error || "Postgres worker failed to start");
    }
    return next;
  }

  function restartWorker() {
    const previous = worker;
    worker = null;
    if (previous) {
      try { previous.terminate(); } catch {}
    }
    worker = spawnWorker();
  }

  function runOnce(sql, params) {
    const sab = new SharedArrayBuffer(8 + BUFFER_BYTES);
    const lock = new Int32Array(sab, 0, 2);
    worker.postMessage({
      sab,
      sql,
      params
    });
    const waited = Atomics.wait(lock, 0, 0, QUERY_TIMEOUT_MS);
    if (waited === "timed-out") {
      const error = new Error("Postgres query timed out");
      error.code = "PG_QUERY_TIMEOUT";
      throw error;
    }
    const payload = readPayload(lock, sab);
    if (!payload.ok) throw new Error(payload.error || "Postgres query failed");
    return payload;
  }

  function querySync(sql, params = []) {
    const translated = translateSql(sql);
    if (translated.skip) return { rows: [], fields: [], rowCount: 0 };
    const queryParams = translated.params || params;
    try {
      return runOnce(translated.sql, queryParams);
    } catch (error) {
      if (!error || error.code !== "PG_QUERY_TIMEOUT") throw error;
      restartWorker();
      return runOnce(translated.sql, queryParams);
    }
  }

  function resultFromRows(payload) {
    if (!payload.rows.length) return [];
    const columns = payload.fields.length ? payload.fields : Object.keys(payload.rows[0]);
    return [{
      columns,
      values: payload.rows.map(row => columns.map(column => row[column]))
    }];
  }

  worker = spawnWorker();

  const db = {
    run(sql, params = []) {
      for (const statement of splitStatements(sql)) {
        querySync(statement, params);
      }
    },
    exec(sql, params = []) {
      const statements = splitStatements(sql);
      if (!statements.length) return [];
      let last = { rows: [], fields: [] };
      for (const statement of statements) {
        last = querySync(statement, params);
      }
      return resultFromRows(last);
    },
    prepare(sql) {
      let bound = [];
      let rows = [];
      let index = 0;
      return {
        bind(params = []) {
          bound = params;
        },
        step() {
          if (index === 0 && rows.length === 0) {
            rows = querySync(sql, bound).rows;
          }
          if (index >= rows.length) return false;
          index += 1;
          return true;
        },
        getAsObject() {
          return rows[index - 1] || {};
        },
        free() {
          rows = [];
          index = 0;
        }
      };
    },
    close() {
      if (worker) worker.terminate();
      worker = null;
    }
  };

  return Promise.resolve(db);
}

module.exports = { openPostgres, translateSql };
