import test from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import {
  HttpAttorneyEscrow,
  escrowWebhookSignature,
  verifyEscrowWebhook,
} from "./escrowHttp";

function listen(
  handler: (request: { method?: string; url?: string; headers: Record<string, string | string[] | undefined> }, body: string) => { status?: number; body: unknown },
): Promise<{ server: Server; url: string }> {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        const result = handler({ method: req.method, url: req.url, headers: req.headers }, body);
        res.statusCode = result.status ?? 200;
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify(result.body));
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

test("opens a matter, confirms funds and releases", async (t) => {
  const paths: string[] = [];
  const { server, url } = await listen((req, body) => {
    paths.push(`${req.method} ${req.url}`);
    assert.equal(String(req.headers.authorization), "Bearer escrow-key");
    if (req.url === "/matters") {
      assert.equal(JSON.parse(body).dealId, "deal_1");
      return {
        body: {
          matterId: "TRUST-1",
          status: "AWAITING_FUNDS",
          attorneyFirm: "Mokoena & Partners",
          lpcNumber: "LPC-1",
          trustAccountRef: "TRUST-ACC",
          conditions: ["Funds cleared"],
        },
      };
    }
    if (req.url?.endsWith("/funds")) {
      return { body: { matterId: "TRUST-1", status: "FUNDS_IN_TRUST" } };
    }
    if (req.url?.endsWith("/release")) {
      assert.equal(JSON.parse(body).beneficiaryRef, "seller-acc");
      return { body: { matterId: "TRUST-1", status: "RELEASED" } };
    }
    return { status: 404, body: { error: "not found" } };
  });
  t.after(() => close(server));

  const escrow = new HttpAttorneyEscrow({ baseUrl: url, apiKey: "escrow-key" });
  const opened = await escrow.openMatter({
    dealId: "deal_1",
    buyerName: "Buyer",
    sellerName: "Seller",
    amountCents: 18_500_000,
  });
  assert.equal(opened.matterId, "TRUST-1");
  assert.equal(opened.status, "AWAITING_FUNDS");

  const funded = await escrow.confirmFunds("TRUST-1");
  assert.equal(funded.status, "FUNDS_IN_TRUST");

  const released = await escrow.instructRelease("TRUST-1", "seller-acc");
  assert.equal(released.status, "RELEASED");

  assert.deepEqual(paths, [
    "POST /matters",
    "POST /matters/TRUST-1/funds",
    "POST /matters/TRUST-1/release",
  ]);
});

test("webhook signatures are HMAC-SHA256 over the raw body", () => {
  const body = JSON.stringify({ type: "funds.received", matterId: "TRUST-1" });
  const signature = escrowWebhookSignature(body, "whsec");
  assert.equal(verifyEscrowWebhook(body, signature, "whsec"), true);
  assert.equal(verifyEscrowWebhook(body, "truncated", "whsec"), false);
  assert.equal(
    verifyEscrowWebhook(body + " ", signature, "whsec"),
    false,
    "a changed body must fail",
  );
});
