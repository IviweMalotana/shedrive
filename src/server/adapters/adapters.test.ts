import test from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { SmileIdProvider, smileSignature, verifySmileWebhook } from "./smileId";
import { HttpVehicleDataProvider } from "./vehicleBureau";

function listen(
  handler: (request: { url?: string; headers: Record<string, string | string[] | undefined> }, body: string) => unknown,
): Promise<{ server: Server; url: string }> {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        const result = handler({ url: req.url, headers: req.headers }, body);
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify(result));
      });
    });
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as AddressInfo).port;
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

const close = (server: Server) =>
  new Promise<void>((resolve) => {
    server.closeAllConnections();
    server.close(() => resolve());
  });

test("Smile ID request is signed and a verified result maps correctly", async (t) => {
  let received: Record<string, unknown> = {};
  const { server, url } = await listen((req, body) => {
    received = JSON.parse(body) as Record<string, unknown>;
    assert.equal(req.url, "/id_verification");
    return {
      ResultCode: "0810",
      ResultText: "ID number verified",
      PartnerParams: { job_id: "job_123" },
    };
  });
  t.after(() => close(server));

  const provider = new SmileIdProvider({
    partnerId: "partner_1",
    apiKey: "super-secret",
    baseUrl: url,
    livenessAttested: true,
  });

  const outcome = await provider.verify({
    userId: "usr_1",
    idNumber: "9001010000080",
    selfieRef: "selfie",
    consentAt: new Date().toISOString(),
  });

  assert.equal(outcome.decision, "VERIFIED");
  assert.equal(outcome.reference, "job_123");
  assert.equal(outcome.idSex, "F");
  assert.equal(received.partner_id, "partner_1");
  assert.equal(received.id_number, "9001010000080");
  assert.equal(
    received.signature,
    smileSignature("super-secret", String(received.timestamp), "partner_1"),
  );
});

test("Smile ID routes a match to review when liveness is not attested", async (t) => {
  const { server, url } = await listen(() => ({
    ResultCode: "0810",
    ResultText: "ID number verified",
  }));
  t.after(() => close(server));

  const provider = new SmileIdProvider({
    partnerId: "partner_1",
    apiKey: "super-secret",
    baseUrl: url,
    livenessAttested: false,
  });

  const outcome = await provider.verify({
    userId: "usr_1",
    idNumber: "9001010000080",
    selfieRef: "selfie",
    consentAt: new Date().toISOString(),
  });

  assert.equal(outcome.decision, "MANUAL_REVIEW");
  assert.ok(outcome.reasons.some((r) => r.includes("manual review")));
});

test("Smile ID failure code maps to FAILED", async (t) => {
  const { server, url } = await listen(() => ({
    ResultCode: "1012",
    ResultText: "ID number does not match",
  }));
  t.after(() => close(server));

  const provider = new SmileIdProvider({
    partnerId: "partner_1",
    apiKey: "secret",
    baseUrl: url,
    livenessAttested: true,
  });

  const outcome = await provider.verify({
    userId: "usr_1",
    idNumber: "9001010000080",
    selfieRef: "selfie",
    consentAt: new Date().toISOString(),
  });

  assert.equal(outcome.decision, "FAILED");
  assert.equal(outcome.nameMatch, false);
});

test("webhook signature verification is timing-safe and rejects a bad signature", () => {
  const timestamp = "2026-12-13T10:00:00.000Z";
  const signature = smileSignature("secret", timestamp, "partner_1");
  assert.equal(verifySmileWebhook("{}", signature, timestamp, "secret", "partner_1"), true);
  assert.equal(verifySmileWebhook("{}", "not-it", timestamp, "secret", "partner_1"), false);
});

test("vehicle bureau adapter sends bearer auth and maps the contract", async (t) => {
  let auth: string | undefined;
  const { server, url } = await listen((req) => {
    auth = String(req.headers.authorization ?? "");
    return {
      reference: "bureau_ref_1",
      vinMatch: true,
      engineNumberMatch: true,
      stolen: false,
      writeOff: false,
      encumbrance: true,
      odometerRollback: false,
      previousOwners: 2,
      marketValueCents: 25_000_000,
      notes: ["Clean except active finance"],
    };
  });
  t.after(() => close(server));

  const provider = new HttpVehicleDataProvider({ baseUrl: url, apiKey: "bureau-key" });
  const result = await provider.lookup({ vin: "WVWZZZ1KZAW123456" });

  assert.equal(auth, "Bearer bureau-key");
  assert.equal(result.reference, "bureau_ref_1");
  assert.equal(result.encumbrance, true);
  assert.equal(result.previousOwners, 2);
});

test("vehicle bureau rejects a response without the risk flags", async (t) => {
  const { server, url } = await listen(() => ({ nope: true }));
  t.after(() => close(server));

  const provider = new HttpVehicleDataProvider({ baseUrl: url, apiKey: "k" });
  await assert.rejects(
    () => provider.lookup({ vin: "ABC123456789" }),
    /Unexpected vehicle-data response/,
  );
});
