# Security: authentication and document storage

Two controls, one principle: **the browser is never trusted, and the file store never sees
plaintext.**

---

## Part 1 — Authentication

### What is implemented

| Control | Implementation |
| --- | --- |
| Sign-in | Phone OTP (6 digits) or a passkey |
| OTP storage | HMAC-SHA256 of `purpose:phone:code`; the code is never stored |
| OTP lifetime | 5 minutes, 5 attempts, single use |
| Rate limits | 5 OTPs per phone/hour, 20 per IP/hour, 10 passkey attempts/15 min |
| Session | 256-bit random token in an `httpOnly`, `SameSite=Lax`, `Secure` (prod) cookie |
| Session storage | Only `sha256(token)` is stored, so a database leak does not leak sessions |
| Session lifetime | 7 days, revocable server-side |
| CSRF | Double-submit cookie (`sd_csrf`) plus `x-csrf-token` header on every mutation |
| Step-up | Fresh OTP grants a 10-minute window tied to the session |
| Passkeys | WebAuthn via `@simplewebauthn/server`; discoverable credentials, user verification required |
| Origin check | Auth endpoints reject cross-origin requests outside the allowlist |

### Step-up policy

These actions require a step-up grant (`session.stepUpUntil > now`):

- releasing escrow (`FUNDS_RELEASED`)
- refunding a deal (`REFUNDED`)
- overriding a risk decision (admin review)
- deleting a document

The API returns `403 { code: "STEP_UP_REQUIRED" }`. The client redirects to `/step-up`, which
sends a fresh OTP, marks the session, and returns the user to the action.

This matters because a stolen session cookie is not enough to move money. The attacker also needs
the phone.

### Flow

```
POST /api/auth/otp/request   { phone }        -> { challengeId, devCode? }
POST /api/auth/otp/verify    { challengeId, code }
                                              -> Set-Cookie: sd_session, sd_csrf
POST /api/auth/passkey/register/options       -> creation options
POST /api/auth/passkey/register/verify        -> stores credential
POST /api/auth/passkey/login/options { phone } -> request options
POST /api/auth/passkey/login/verify           -> session
POST /api/auth/step-up/request                -> { challengeId, devCode? }
POST /api/auth/step-up/verify                 -> { stepUpUntil }
POST /api/auth/logout                         -> revokes and clears
GET  /api/auth/me                             -> user + step-up state
```

### Development behaviour

`AUTH_DEV_ECHO_OTP=true` (default outside production) returns the code in the API response and the
login page displays it. The console SMS adapter logs only a masked number and message length, never
the code.

In production, `OTP_PEPPER` and `DOCUMENT_ENCRYPTION_KEY` must be set or the app refuses to issue
codes / store documents. `AUTH_DEV_ECHO_OTP` should be `false`.

### Passkeys

`WEBAUTHN_RP_ID` must be the registrable domain (`shedrive.co.za`, not `https://…`).
`WEBAUTHN_ORIGIN` must match the exact browser origin, including scheme and port.

Registration requires an existing session and a CSRF token. Sign-in options are rate limited and
return the same error whether or not the number has a passkey.

The server library verifies the challenge, origin, RP ID, user verification and signature, and
updates the signature counter to detect cloned authenticators.

### Deliberate limitations (fix before scale)

1. **Rate limits are in-process.** One instance is fine. Multiple instances need Redis or an edge
   limiter. The interface in `src/server/auth/rateLimit.ts` can stay the same.
2. **No session rotation on step-up.** Rotating the session ID after a privilege change would
   harden against fixation.
3. **No device binding.** A session is not tied to a device fingerprint. The cookie attributes and
   step-up are the current controls.
4. **No account recovery.** Lost phone plus lost passkey means manual support. Build a verified
   recovery flow before launch.
5. **No session management UI.** Users cannot list and revoke other sessions yet.
6. **Admin roles are seed data.** Replace with a role table and audited role changes.
7. **Passkey E2E is not automated.** Options generation and the full flow are wired, but a real
   authenticator is needed. Add a Playwright virtual authenticator before launch.
8. **SMS is a console adapter by default.** Set `SMS_HTTP_URL`/`SMS_HTTP_API_KEY` for a real
   provider. SMS is still phishable; passkeys should be the default for high-value users.

---

## Part 2 — Document storage

### What is implemented

| Control | Implementation |
| --- | --- |
| Encryption at rest | AES-256-GCM per file, random data key, data key wrapped by a KEK |
| Key separation | KEK comes from `DOCUMENT_ENCRYPTION_KEY`, never stored with the blob |
| Integrity | GCM auth tag plus a SHA-256 of the plaintext checked after decryption |
| Malware scanning | Pluggable scanner; scans plaintext **before** encryption; fails closed |
| Content validation | 15 MB limit, allowlist (PDF/JPEG/PNG), magic-byte sniffing |
| Access control | Owner, counterparty on the deal, attorney or admin only |
| Audit | Upload, access, rejection and deletion are all appended to the hash-chained log |
| Retention | FICA/KYC/DEAL 5 years; DISPUTE indefinite; legal hold overrides |
| Deletion | Refused until retention expires and no legal hold; blob deleted, record soft-deleted |
| Path safety | Storage keys are validated and cannot escape the root |

### Storage layout

```
.data/documents/documents/2026/12/doc_<uuid>.enc
```

The file name is random; the metadata row (`documents` entity) holds the encryption envelope,
hashes, MIME type, owner, retention class and scan result.

### Flow

```
POST   /api/documents                 multipart: file, ownerType, ownerId, type
GET    /api/documents/:id/download    authenticated, audited, no-store
DELETE /api/documents/:id             step-up + retention + legal hold
```

Upload order: validate → scan → encrypt → store blob → insert metadata → audit. If the metadata
insert fails, the blob is deleted.

### Production requirements

1. **Use object storage, not local disk.** Implement `BlobStore` against S3/R2/GCS with SSE-KMS,
   versioning and object lock. The interface is in `src/server/storage/local.ts`.
2. **Put the KEK in a KMS/HSM.** `DOCUMENT_ENCRYPTION_KEY` is acceptable for staging, not for
   production. Envelope encryption means you can rotate the KEK by rewrapping data keys.
3. **Real malware scanning.** Point `MALWARE_SCANNER=http` at ClamAV REST, a cloud malware-scanning
   service, or an S3 scanning pipeline. The mock only detects EICAR.
4. **Run retention sweeps.** `isDeletable` is implemented, but nothing schedules it. Add a daily job
   that deletes eligible blobs, with a dry-run mode and an audit summary.
5. **Backups and legal hold.** Backups must respect deletion; a legal hold must survive restores.
6. **Virus-scanning of downloads.** Consider re-scanning on read for documents uploaded before a
   scanner update.
7. **Watermarking and previews.** Generate watermarked PDFs or image previews server-side; never
   expose the original without an audit entry.
8. **POPIA.** Documents contain identity data. Add retention reporting, data-subject access export,
   and a documented cross-border transfer assessment if the bucket is offshore.

### Tests

`src/server/storage/storage.test.ts` proves:

- encryption round-trips and tampered ciphertext fails;
- plaintext never hits disk;
- EICAR is rejected and no blob is written;
- a non-owner cannot read;
- a tampered blob fails the integrity check;
- MIME/content mismatch is rejected;
- retention blocks deletion until expiry;
- legal hold overrides expiry;
- the retention boundary is computed correctly.

`src/server/auth/auth.test.ts` proves:

- South African phone normalisation;
- OTP request/verify signs in a seeded user;
- codes are single-use;
- attempts are capped;
- sessions resolve, revoke and carry step-up grants;
- unknown numbers get a challenge but no session.

---

## Threat model notes

| Threat | Control |
| --- | --- |
| Stolen session cookie | httpOnly, short-lived, revocable, step-up for money |
| Credential stuffing | No passwords; OTP rate limits; passkeys |
| Phishing OTP | Passkeys are phishing-resistant; step-up limits blast radius |
| SIM swap | Step-up alone is not enough for high-value release; add call-back or passkey step-up |
| Malicious upload | Scan before encrypt; allowlist; magic bytes; size cap |
| Storage breach | Ciphertext only; KEK separate; per-file keys |
| Insider reading documents | Access checks and audit on every read; least privilege |
| Replay of WebAuthn | Challenge store, single use, counter update |
| CSRF | Double-submit token on every mutation |
| Enumeration | Generic verify errors; OTP request always succeeds |

The biggest residual risk is **SIM swap plus a stolen session**. Before handling real money, make
step-up require a passkey as well as (or instead of) SMS for admin and attorney roles.
