import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import type { DocumentEncryption } from "@/domain/types";

/**
 * Envelope encryption:
 *   - a random 256-bit data key encrypts the file (AES-256-GCM)
 *   - the data key is wrapped with the key-encryption key (KEK) from the env
 *   - the KEK never touches the blob store; rotating it only rewraps data keys
 */

export function documentKek(): Buffer {
  const raw = process.env.DOCUMENT_ENCRYPTION_KEY;
  if (raw) {
    const key = Buffer.from(raw, "base64");
    if (key.length !== 32) {
      throw new Error("DOCUMENT_ENCRYPTION_KEY must be 32 bytes, base64 encoded");
    }
    return key;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("DOCUMENT_ENCRYPTION_KEY must be set in production");
  }
  return createHash("sha256")
    .update(process.env.SESSION_SECRET ?? "dev-document-key-change-me")
    .digest();
}

export function keyIdFor(kek: Buffer): string {
  return createHash("sha256").update(kek).digest("hex").slice(0, 12);
}

export function encryptDocument(
  plaintext: Buffer,
  kek: Buffer,
): { ciphertext: Buffer; encryption: DocumentEncryption } {
  const dataKey = randomBytes(32);
  const iv = randomBytes(12);

  const cipher = createCipheriv("aes-256-gcm", dataKey, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  const wrapIv = randomBytes(12);
  const wrapCipher = createCipheriv("aes-256-gcm", kek, wrapIv);
  const wrapped = Buffer.concat([wrapCipher.update(dataKey), wrapCipher.final()]);
  const wrapTag = wrapCipher.getAuthTag();

  return {
    ciphertext,
    encryption: {
      alg: "AES-256-GCM",
      keyId: keyIdFor(kek),
      iv: iv.toString("base64url"),
      tag: tag.toString("base64url"),
      wrappedKey: Buffer.concat([wrapIv, wrapTag, wrapped]).toString("base64url"),
    },
  };
}

export function decryptDocument(
  ciphertext: Buffer,
  encryption: DocumentEncryption,
  kek: Buffer,
): Buffer {
  const wrappedBlob = Buffer.from(encryption.wrappedKey, "base64url");
  const wrapIv = wrappedBlob.subarray(0, 12);
  const wrapTag = wrappedBlob.subarray(12, 28);
  const wrapped = wrappedBlob.subarray(28);

  const unwrap = createDecipheriv("aes-256-gcm", kek, wrapIv);
  unwrap.setAuthTag(wrapTag);
  const dataKey = Buffer.concat([unwrap.update(wrapped), unwrap.final()]);

  const decipher = createDecipheriv(
    "aes-256-gcm",
    dataKey,
    Buffer.from(encryption.iv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(encryption.tag, "base64url"));
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}
