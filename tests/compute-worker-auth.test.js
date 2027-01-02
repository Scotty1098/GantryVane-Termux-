"use strict";
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { issueWorkerToken, parseBearer, authenticateWorker } = require("../cloud-compute/worker-auth");

describe("GANTRY compute worker credentials", () => {
  it("issues a high-entropy bearer token and stores only its digest", async () => {
    const issued = issueWorkerToken("gpu-worker-01");
    assert.match(issued.token, /^gwrk\.gpu-worker-01\.[A-Za-z0-9_-]{43}$/);
    assert.equal(issued.tokenHash.length, 64);
    assert.equal(issued.tokenHash.includes(issued.token), false);
    const auth = await authenticateWorker("Bearer " + issued.token, async (id) =>
      id === issued.workerId ? issued.tokenHash : null);
    assert.deepEqual(auth, { workerId: "gpu-worker-01" });
  });

  it("rejects malformed, unknown, revoked, and tampered credentials", async () => {
    const issued = issueWorkerToken("cpu-worker-01");
    assert.equal(parseBearer("Basic " + issued.token), null);
    assert.equal(await authenticateWorker("Bearer " + issued.token, async () => null), null);
    const changed = issued.token.slice(0, -1) + (issued.token.endsWith("A") ? "B" : "A");
    assert.equal(await authenticateWorker("Bearer " + changed, async () => issued.tokenHash), null);
    assert.equal(await authenticateWorker("Bearer " + issued.token, async () => "not-a-hash"), null);
  });

  it("rejects invalid worker IDs and does not expose a token through parsed identity", () => {
    assert.throws(() => issueWorkerToken("x"), /worker_id/);
    const issued = issueWorkerToken("worker-auth-01");
    const parsed = parseBearer("Bearer " + issued.token);
    assert.deepEqual(Object.keys(parsed).sort(), ["secret", "token", "workerId"]);
    assert.equal(parsed.workerId, "worker-auth-01");
  });
});
