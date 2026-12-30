const { parentPort, workerData } = require("worker_threads");
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: workerData.connectionString,
  ssl: workerData.ssl,
  max: 4,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10_000,
  statement_timeout: 15_000,
  query_timeout: 15_000
});

pool.on("error", error => {
  console.error("Postgres pool discarded a broken connection:", error.message);
});

pool.on("connect", client => {
  client.on("error", error => {
    console.error("Postgres client connection error:", error.message);
  });
});

function writeResponse(lock, bytes, payload) {
  const encoded = Buffer.from(JSON.stringify(payload));
  if (encoded.length > bytes.length) {
    const fallback = Buffer.from(JSON.stringify({ ok: false, error: "Database response was too large." }));
    bytes.set(fallback.subarray(0, bytes.length));
    Atomics.store(lock, 1, fallback.length);
  } else {
    bytes.set(encoded);
    Atomics.store(lock, 1, encoded.length);
  }
  Atomics.store(lock, 0, 2);
  Atomics.notify(lock, 0);
}

function signalReady(payload) {
  if (!workerData.readySab) {
    parentPort.postMessage(payload.ok ? { ready: true } : { ready: false, error: payload.error });
    return;
  }
  const lock = new Int32Array(workerData.readySab, 0, 2);
  const bytes = new Uint8Array(workerData.readySab, 8);
  writeResponse(lock, bytes, payload);
}

function isConnectionError(error) {
  const code = String(error && error.code ? error.code : "");
  const message = String(error && error.message ? error.message : error || "");
  if (/^(ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|ENOTFOUND|EAI_AGAIN|57P01|57P02|57P03|08000|08001|08003|08004|08006)$/.test(code)) {
    return true;
  }
  return /connection terminated|connection timeout|timeout expired|server closed the connection|Client has encountered a connection error|terminating connection|Connection ended|not queryable|Query read timeout|Connection terminated unexpectedly/i.test(message);
}

async function queryWithRetry(sql, params) {
  try {
    return await pool.query(sql, params);
  } catch (error) {
    if (!isConnectionError(error)) throw error;
    return pool.query(sql, params);
  }
}

let queue = Promise.resolve();

async function main() {
  const client = await pool.connect();
  try {
    await client.query("SELECT 1");
  } finally {
    client.release();
  }

  parentPort.on("message", message => {
    queue = queue.then(async () => {
      const lock = new Int32Array(message.sab, 0, 2);
      const bytes = new Uint8Array(message.sab, 8);
      try {
        const result = await queryWithRetry(message.sql, message.params || []);
        writeResponse(lock, bytes, {
          ok: true,
          rows: result.rows,
          fields: result.fields.map(field => field.name),
          rowCount: result.rowCount
        });
      } catch (error) {
        writeResponse(lock, bytes, { ok: false, error: error.message });
      }
    }).catch(() => {});
  });

  signalReady({ ok: true });
}

main().catch(error => {
  signalReady({ ok: false, error: error.message });
});
