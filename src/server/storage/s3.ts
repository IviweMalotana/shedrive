import { createHash, createHmac } from "node:crypto";
import type { BlobStore } from "./local";

/**
 * S3-compatible blob store with SigV4. Works with AWS S3, Cloudflare R2
 * (region "auto", path-style) and MinIO.
 *
 * The bucket should have encryption at rest (SSE-KMS or R2 default), versioning
 * where appropriate, and a lifecycle policy that does not outlive retention.
 */

export interface S3Config {
  bucket: string;
  region: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  forcePathStyle?: boolean;
}

const EMPTY_SHA256 = createHash("sha256").update("").digest("hex");

function sha256Hex(value: Buffer | string): string {
  return createHash("sha256").update(value).digest("hex");
}

function hmac(key: Buffer | string, value: string): Buffer {
  return createHmac("sha256", key).update(value).digest();
}

export class S3BlobStore implements BlobStore {
  constructor(private readonly config: S3Config) {}

  private urlFor(key: string): URL {
    const url = new URL(this.config.endpoint);
    const safeKey = key
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/");
    if (this.config.forcePathStyle ?? true) {
      url.pathname = `${url.pathname.replace(/\/$/, "")}/${this.config.bucket}/${safeKey}`;
    } else {
      url.host = `${this.config.bucket}.${url.host}`;
      url.pathname = `${url.pathname.replace(/\/$/, "")}/${safeKey}`;
    }
    return url;
  }

  private sign(method: string, url: URL, payloadHash: string): Record<string, string> {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
    const dateStamp = amzDate.slice(0, 8);

    const canonicalUri = url.pathname
      .split("/")
      .map((part) => encodeURIComponent(decodeURIComponent(part)))
      .join("/");

    const query = [...url.searchParams.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");

    const canonicalHeaders =
      `host:${url.host}\n` +
      `x-amz-content-sha256:${payloadHash}\n` +
      `x-amz-date:${amzDate}\n`;
    const signedHeaders = "host;x-amz-content-sha256;x-amz-date";

    const canonicalRequest = [
      method,
      canonicalUri,
      query,
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join("\n");

    const scope = `${dateStamp}/${this.config.region}/s3/aws4_request`;
    const stringToSign = [
      "AWS4-HMAC-SHA256",
      amzDate,
      scope,
      sha256Hex(canonicalRequest),
    ].join("\n");

    const dateKey = hmac(`AWS4${this.config.secretAccessKey}`, dateStamp);
    const regionKey = hmac(dateKey, this.config.region);
    const serviceKey = hmac(regionKey, "s3");
    const signingKey = hmac(serviceKey, "aws4_request");
    const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");

    return {
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      authorization:
        `AWS4-HMAC-SHA256 Credential=${this.config.accessKeyId}/${scope}, ` +
        `SignedHeaders=${signedHeaders}, Signature=${signature}`,
    };
  }

  async put(key: string, bytes: Buffer): Promise<void> {
    const url = this.urlFor(key);
    const payloadHash = sha256Hex(bytes);
    const response = await fetch(url, {
      method: "PUT",
      headers: { ...this.sign("PUT", url, payloadHash), "content-type": "application/octet-stream" },
      body: new Uint8Array(bytes),
    });
    if (!response.ok) throw new Error(`S3 PUT failed: ${response.status}`);
  }

  async get(key: string): Promise<Buffer> {
    const url = this.urlFor(key);
    const response = await fetch(url, {
      method: "GET",
      headers: this.sign("GET", url, EMPTY_SHA256),
    });
    if (!response.ok) throw new Error(`S3 GET failed: ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  }

  async delete(key: string): Promise<void> {
    const url = this.urlFor(key);
    const response = await fetch(url, {
      method: "DELETE",
      headers: this.sign("DELETE", url, EMPTY_SHA256),
    });
    if (!response.ok && response.status !== 404) {
      throw new Error(`S3 DELETE failed: ${response.status}`);
    }
  }

  async exists(key: string): Promise<boolean> {
    const url = this.urlFor(key);
    const response = await fetch(url, {
      method: "HEAD",
      headers: this.sign("HEAD", url, EMPTY_SHA256),
    });
    return response.ok;
  }
}
