const { parentPort, workerData } = require("worker_threads");
const { Client } = require("pg");

const client = new Client({
  connectionString: workerData.connectionString,
  ssl: workerData.ssl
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

async function main() {
  await client.connect();
  parentPort.on("message", async message => {
    const lock = new Int32Array(message.sab, 0, 2);
    const bytes = new Uint8Array(message.sab, 8);
    try {
      const result = await client.query(message.sql, message.params || []);
      writeResponse(lock, bytes, {
        ok: true,
        rows: result.rows,
        fields: result.fields.map(field => field.name),
        rowCount: result.rowCount
      });
    } catch (error) {
      writeResponse(lock, bytes, { ok: false, error: error.message });
    }
  });
  parentPort.postMessage({ ready: true });
}

main().catch(error => {
  parentPort.postMessage({ ready: false, error: error.message });
});
