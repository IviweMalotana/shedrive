import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { S3BlobStore } from "./s3";

function listen(): Promise<{ server: Server; url: string; objects: Map<string, Buffer>; seen: string[] }> {
  const objects = new Map<string, Buffer>();
  const seen: string[] = [];
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
      req.on("end", () => {
        const key = (req.url ?? "").replace("/docs/", "");
        seen.push(`${req.method} ${key}`);
        if (req.method === "PUT") {
          objects.set(key, Buffer.concat(chunks));
          res.statusCode = 200;
        } else if (req.method === "GET") {
          const body = objects.get(key);
          res.statusCode = body ? 200 : 404;
          if (body) res.end(body);
          else res.end();
          return;
        } else if (req.method === "HEAD") {
          res.statusCode = objects.has(key) ? 200 : 404;
        } else if (req.method === "DELETE") {
          objects.delete(key);
          res.statusCode = 204;
        }
        res.end();
      });
    });
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as AddressInfo).port;
      resolve({ server, url: `http://127.0.0.1:${port}`, objects, seen });
    });
  });
}

const close = (server: Server) =>
  new Promise<void>((resolve) => {
    server.closeAllConnections();
    server.close(() => resolve());
  });

test("s3 adapter signs requests and round-trips objects", async (t) => {
  const { server, url, objects, seen } = await listen();
  t.after(() => close(server));

  let lastAuth = "";
  server.on("request", (req) => {
    lastAuth = String(req.headers.authorization ?? "");
  });

  const s3 = new S3BlobStore({
    bucket: "docs",
    region: "auto",
    endpoint: url,
    accessKeyId: "AKIAEXAMPLE",
    secretAccessKey: "secret",
    forcePathStyle: true,
  });

  const payload = Buffer.from("encrypted-bytes");
  await s3.put("documents/2026/12/a.enc", payload);

  assert.match(lastAuth, /^AWS4-HMAC-SHA256 Credential=AKIAEXAMPLE\//);
  assert.match(lastAuth, /SignedHeaders=host;x-amz-content-sha256;x-amz-date/);
  assert.equal(objects.get("documents/2026/12/a.enc")?.toString(), "encrypted-bytes");

  const fetched = await s3.get("documents/2026/12/a.enc");
  assert.equal(fetched.toString(), "encrypted-bytes");
  assert.equal(await s3.exists("documents/2026/12/a.enc"), true);
  assert.equal(await s3.exists("documents/2026/12/missing.enc"), false);

  await s3.delete("documents/2026/12/a.enc");
  assert.equal(await s3.exists("documents/2026/12/a.enc"), false);

  assert.deepEqual(seen, [
    "PUT documents/2026/12/a.enc",
    "GET documents/2026/12/a.enc",
    "HEAD documents/2026/12/a.enc",
    "HEAD documents/2026/12/missing.enc",
    "DELETE documents/2026/12/a.enc",
    "HEAD documents/2026/12/a.enc",
  ]);
});

test("s3 payload hash is the sha256 of the body", async (t) => {
  const { server, url } = await listen();
  t.after(() => close(server));

  let contentHash = "";
  let auth = "";
  server.on("request", (req) => {
    contentHash = String(req.headers["x-amz-content-sha256"] ?? "");
    auth = String(req.headers.authorization ?? "");
  });

  const s3 = new S3BlobStore({
    bucket: "docs",
    region: "auto",
    endpoint: url,
    accessKeyId: "AKIAEXAMPLE",
    secretAccessKey: "secret",
  });

  const payload = Buffer.from("hello");
  await s3.put("documents/x.enc", payload);
  assert.equal(contentHash, createHash("sha256").update(payload).digest("hex"));
  assert.ok(auth.includes("Signature="));
});
