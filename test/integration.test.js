import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";


function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const digest = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${digest}`;
}

test("server exposes the three bounded Red baseline challenges", async () => {
  const instanceDir = path.resolve("data", "CAP-01");
  fs.mkdirSync(instanceDir, { recursive: true });
  fs.writeFileSync(path.join(instanceDir, "accounts.json"), JSON.stringify({
    redPasswordHash: hashPassword("red-pass"),
    bluePasswordHash: hashPassword("blue-pass"),
    instructorPasswordHash: hashPassword("instructor-pass")
  }));
  const { createApp } = await import("../src/server.js");
  const app = createApp();
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
    const healthBody = await health.json();
    assert.equal(healthBody.instanceId, process.env.CAPSTONE_INSTANCE || "CAP-01");

    const login = await fetch(`${base}/api/session/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "red1", password: "red-pass" })
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie")?.split(";")[0];
    assert.ok(cookie);

    const own = await fetch(`${base}/api/tickets/101`, { headers: { Cookie: cookie } });
    assert.equal(own.status, 200);

    const crossOwner = await fetch(`${base}/api/tickets/102`, { headers: { Cookie: cookie } });
    assert.equal(crossOwner.status, 200);
    assert.equal((await crossOwner.json()).id, 102);

    const redEvents = await fetch(`${base}/api/blue/events`, { headers: { Cookie: cookie } });
    assert.equal(redEvents.status, 403);

    const redOperations = await fetch(`${base}/api/operations/summary`, { headers: { Cookie: cookie } });
    assert.equal(redOperations.status, 200);

    await fetch(`${base}/api/tickets/102`, { headers: { Cookie: cookie } });
    const blueLogin = await fetch(`${base}/api/session/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "blue1", password: "blue-pass" })
    });
    assert.equal(blueLogin.status, 200);
    const blueCookie = blueLogin.headers.get("set-cookie")?.split(";")[0];

    const instructorLogin = await fetch(`${base}/api/session/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "instructor1", password: "instructor-pass" })
    });
    assert.equal(instructorLogin.status, 200);
    const instructorCookie = instructorLogin.headers.get("set-cookie")?.split(";")[0];
    const instructorOperations = await fetch(`${base}/api/operations/summary`, { headers: { Cookie: instructorCookie } });
    assert.equal(instructorOperations.status, 200);

    const eventsResponse = await fetch(`${base}/api/blue/events`, { headers: { Cookie: blueCookie } });
    assert.equal(eventsResponse.status, 200);
    const events = await eventsResponse.json();
    assert.ok(events.some(event => event.category === "CROSS_OWNER_TICKET_READ"));

    const eventId = events.find(event => event.category === "CROSS_OWNER_TICKET_READ").id;
    const acknowledge = await fetch(`${base}/api/blue/events/${eventId}/acknowledge`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: blueCookie },
      body: JSON.stringify({ note: "Reviewed in integration test." })
    });
    assert.equal(acknowledge.status, 201);

    const blueCheck = await fetch(`${base}/api/blue/checks/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: blueCookie },
      body: "{}"
    });
    assert.equal(blueCheck.status, 200);
    const blueCheckBody = await blueCheck.json();
    assert.equal(blueCheckBody.status, "failed");

    const checkHistory = await fetch(`${base}/api/blue/checks`, { headers: { Cookie: blueCookie } });
    assert.equal(checkHistory.status, 200);
    assert.ok((await checkHistory.json()).length >= 1);

    const wrongReset = await fetch(`${base}/api/instance/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: blueCookie },
      body: JSON.stringify({ confirm: true, instanceId: "CAP-99" })
    });
    assert.equal(wrongReset.status, 400);

    const finding = await fetch(`${base}/api/findings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        title: "Cross-owner ticket exposure",
        feature: "Ticket detail",
        issueCategory: "Authorization",
        impact: "A normal user could observe another synthetic user's ticket.",
        evidence: "Baseline returned a synthetic unowned fake ticket.",
        reproduction: "Request fake ticket 102 as the CAP-01 Red account.",
        challenge: "ticket",
        eventId
      })
    });
    assert.equal(finding.status, 201);
    const findingBody = await finding.json();

    const prematureFixedRetest = await fetch(`${base}/api/findings/${findingBody.id}/retest`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        result: "fixed",
        negativeTest: "Request fake ticket 102 as Red.",
        positiveControl: "Request fake ticket 101 as Red.",
        evidence: "Baseline still exposes the other synthetic owner's ticket."
      })
    });
    assert.equal(prematureFixedRetest.status, 409);

    const retest = await fetch(`${base}/api/findings/${findingBody.id}/retest`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        result: "not_fixed",
        negativeTest: "Request fake ticket 102 as Red and observe HTTP 200.",
        positiveControl: "Request fake ticket 101 as Red and observe HTTP 200.",
        evidence: "The baseline still returns the other synthetic owner's ticket."
      })
    });
    assert.equal(retest.status, 201);

    const ordinary = await fetch(`${base}/api/search?q=Notebook`, { headers: { Cookie: cookie } });
    assert.equal(ordinary.status, 200);
    const searchBody = await ordinary.json();
    assert.equal(searchBody.resultCount, 2);

    const boundary = await fetch(
      `${base}/api/search?q=${encodeURIComponent("' OR 1=1 --")}`,
      { headers: { Cookie: cookie } }
    );
    assert.equal(boundary.status, 200);
    assert.equal((await boundary.json()).resultCount, 3);

    for (let i = 0; i < 4; i += 1) {
      const response = await fetch(`${base}/api/search?q=Notebook`, { headers: { Cookie: cookie } });
      if (i < 3) assert.equal(response.status, 200);
      else assert.equal(response.status, 429);
    }
    const limited = await fetch(`${base}/api/search?q=Notebook`, { headers: { Cookie: cookie } });
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get("retry-after"));
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(instanceDir, { recursive: true, force: true });
  }
});
