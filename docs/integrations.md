# Integration adapters

Every provider sits behind a contract in `src/domain/integrations.ts`. The app never imports a
vendor SDK. Selecting a real provider is an environment change, not a code change.

| Adapter | Default | Real implementation | Verified how |
| --- | --- | --- | --- |
| KYC | `MockKycProvider` | `SmileIdProvider` | Local conformance server (signature + mapping) |
| Vehicle data | `MockVehicleDataProvider` | `HttpVehicleDataProvider` | Local conformance server (auth + contract) |
| Attorney escrow | `MockAttorneyEscrow` | `HttpAttorneyEscrow` | Local conformance server (contract + webhook HMAC) |
| Bank finance | `MockFinancePartner` | Not yet built | Contract defined |
| Notifications | `ConsoleNotificationService` | Not yet built | Contract defined |

**No live sandbox call has been made.** There are no credentials in this environment. The adapters
are built and tested against local servers that implement the expected contract. The go-live
checklist below is what remains.

---

## KYC — Smile ID

### Environment

```bash
KYC_PROVIDER=smileid
SMILE_ID_PARTNER_ID=...
SMILE_ID_API_KEY=...
SMILE_ID_BASE_URL=https://api.smileidentity.com/v1
SMILE_ID_SUCCESS_CODE=0810
SMILE_ID_LIVENESS_ATTESTED=false
```

### Request

`POST {base}/id_verification` with:

| Field | Value |
| --- | --- |
| `partner_id` | Partner ID |
| `signature` | `base64(HMAC-SHA256(api_key, timestamp + partner_id + "sid_request"))` |
| `timestamp` | ISO 8601 |
| `source_sdk` | `rest_api` |
| `source_sdk_version` | `1.0.0` |
| `country` | `ZA` |
| `id_type` | `NATIONAL_ID` |
| `id_number` | The member's ID number |
| `first_name`, `last_name`, `dob`, `phone_number` | Optional, from the member profile |
| `consent` | `true` |

### Response mapping

| Provider | Our outcome |
| --- | --- |
| `ResultCode === SMILE_ID_SUCCESS_CODE` (default `0810`) | match |
| match + `SMILE_ID_LIVENESS_ATTESTED=true` | `VERIFIED` |
| match + liveness not attested | `MANUAL_REVIEW` |
| anything else | `FAILED` |

### The liveness caveat — read this

The ID API matches an ID number and personal details. It does **not** prove that the person holding
the phone is the ID holder. Our women-only gate must not be passable with a stolen ID number.

Until the selfie/liveness leg is implemented (Smile ID SmartSelfie or Biometric KYC) and verified,
successful ID checks are deliberately routed to `MANUAL_REVIEW`. Do not flip
`SMILE_ID_LIVENESS_ATTESTED=true` to "make the demo work". That flag is an attestation that a human
liveness check exists.

### Webhook verification

`verifySmileWebhook(payload, signature, timestamp, apiKey, partnerId)` is exported and tested. It
uses `timingSafeEqual`. Use the raw request body, not a re-serialised object.

### Confirm against the sandbox before go-live

1. Exact endpoint (`/id_verification` vs a versioned path).
2. The success and review result codes for your account.
3. Whether `dob` must be `YYYYMMDD` or ISO.
4. Whether `first_name`/`last_name` are mandatory for ZA.
5. Whether the signature base string is exactly `timestamp + partner_id + "sid_request"`.
6. Webhook header name and retry behaviour.
7. Rate limits and IP allowlisting.

Treat the code as the client half of a contract; the sandbox is the other half.

---

## Attorney escrow

### Environment

```bash
ESCROW_MODE=http
ESCROW_BASE_URL=https://...
ESCROW_API_KEY=...
ESCROW_WEBHOOK_SECRET=...
```

### Contract

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/matters` | `{ dealId, buyerName, sellerName, amountCents }` | `{ matterId, status, attorneyFirm, lpcNumber, trustAccountRef, conditions }` |
| POST | `/matters/:id/funds` | `{}` | matter |
| POST | `/matters/:id/release` | `{ beneficiaryRef }` | matter |
| POST | `/matters/:id/refund` | `{}` | matter |
| GET | `/matters/:id` | — | matter |

Status values: `MATTER_OPENED`, `AWAITING_FUNDS`, `FUNDS_IN_TRUST`, `RELEASE_INSTRUCTED`,
`RELEASED`, `REFUNDED`, `ON_HOLD`.

### Webhook

`POST /api/webhooks/escrow`, header `x-escrow-signature` = HMAC-SHA256 hex of the raw body using
`ESCROW_WEBHOOK_SECRET`. Events: `matter.opened`, `funds.received`, `funds.released`,
`funds.refunded`, `dispute.opened`. The handler updates the deal's escrow status and appends an
audit entry.

### Confirm with the firm

1. Whether their system exposes a matter API at all, or only email/portal.
2. Exact status names and who is allowed to instruct release.
3. Whether the webhook is signed and with what secret/algorithm.
4. Release turnaround and cut-off times.
5. Substitution and continuity if the firm or relationship ends.

---

## Vehicle data — licensed bureau

### Environment

```bash
VEHICLE_DATA_PROVIDER=http
VEHICLE_DATA_BASE_URL=https://...
VEHICLE_DATA_API_KEY=...
VEHICLE_DATA_PATH=/vehicle/lookup
```

### Request

`POST {base}{path}` with `Authorization: Bearer <key>` and:

```json
{ "vin": "WVWZZZ1KZAW123456", "registrationNumber": "CA 123 456" }
```

### Response contract

Risk-critical booleans are **required**. A missing flag is an error, never a default of `false` —
silently treating an absent stolen flag as "clean" is how a stolen car becomes a verified listing.

```json
{
  "reference": "bureau_ref_1",
  "vinMatch": true,
  "engineNumberMatch": true,
  "stolen": false,
  "writeOff": false,
  "encumbrance": true,
  "odometerRollback": false,
  "previousOwners": 2,
  "marketValueCents": 25000000,
  "notes": ["Active finance"]
}
```

`marketValueCents` feeds the price-anomaly rule (`BEH-001`). If the provider returns rands, convert
in the mapping, not in the domain.

### Provider reality

TransUnion Auto, Lightstone and CheckSure do not publish public sandboxes; access is contractual.
Confirm with the contracted provider:

- endpoint and auth scheme (Bearer, API key header, mTLS);
- exact field names and units;
- whether the response is synchronous or a job/poll model;
- the meaning of `encumbrance` (does it include insurance write-off claims?);
- rate limits and caching rules;
- whether a VIN-only lookup is sufficient or the registration number is required.

Keep the mapping in `mapBureauResponse`. If a second provider differs materially, add a second
mapper rather than branching inside the domain.

---

## Testing

`src/server/adapters/adapters.test.ts` starts real local HTTP servers and asserts:

- the Smile ID signature is computed over the documented base string;
- a success code maps to `VERIFIED` only when liveness is attested;
- a success code without attestation routes to `MANUAL_REVIEW`;
- a failure code maps to `FAILED`;
- webhook verification accepts the right signature and rejects a wrong one;
- the bureau request carries bearer auth;
- an incomplete bureau response is rejected.

```bash
npm test
```

These tests prove our client behaviour, not the vendor's. They will not catch a wrong endpoint or a
renamed field. Only the sandbox does that.

---

## Go-live checklist

- [ ] Sandbox credentials issued and stored in the secret manager, not `.env` in git.
- [ ] A single end-to-end verification against the sandbox, recorded (request ID, result).
- [ ] Webhook endpoint deployed with a public HTTPS URL and signature verification enabled.
- [ ] Failure and timeout paths exercised: what happens when KYC is down at 2am?
- [ ] Rate limits and backoff confirmed.
- [ ] Data processing agreement signed (POPIA operator agreement).
- [ ] Cross-border transfer assessment if the provider stores data offshore (POPIA s72).
- [ ] Retention confirmed: the provider must not keep biometric data longer than necessary.
- [ ] Fallback policy: manual review queue when the provider is unavailable.
- [ ] Cost per verification and per history report modelled into the unit economics.
