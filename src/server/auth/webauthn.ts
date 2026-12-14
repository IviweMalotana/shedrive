import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransportFuture,
  type Base64URLString,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { getRepo } from "@/server/repo";
import type { PasskeyCredential, WebauthnChallenge } from "@/domain/auth";
import { CHALLENGE_TTL_MS } from "@/domain/auth";
import type { User } from "@/domain/types";
import { normalisePhone } from "./crypto";

export function rpConfig() {
  return {
    rpID: process.env.WEBAUTHN_RP_ID ?? "localhost",
    rpName: process.env.WEBAUTHN_RP_NAME ?? "SheDrive",
    origin: process.env.WEBAUTHN_ORIGIN ?? process.env.APP_URL ?? "http://localhost:3000",
  };
}

function toCredential(cred: PasskeyCredential) {
  return {
    id: cred.id as Base64URLString,
    publicKey: Buffer.from(cred.publicKey, "base64url"),
    counter: cred.counter,
    transports: cred.transports as AuthenticatorTransportFuture[] | undefined,
  };
}

async function storeChallenge(
  challenge: string,
  purpose: "REGISTER" | "LOGIN",
  userId?: string,
): Promise<string> {
  const repo = await getRepo();
  const now = new Date();
  const record: WebauthnChallenge = {
    id: `wac_${now.getTime().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    challenge,
    purpose,
    userId,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + CHALLENGE_TTL_MS).toISOString(),
  };
  await repo.insert("webauthnChallenges", record);
  return record.id;
}

export async function startRegistration(user: User): Promise<{
  challengeId: string;
  options: PublicKeyCredentialCreationOptionsJSON;
}> {
  const repo = await getRepo();
  const db = await repo.loadAll();
  const existing = db.passkeyCredentials.filter((c) => c.userId === user.id);
  const { rpID, rpName } = rpConfig();

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userID: new TextEncoder().encode(user.id),
    userName: user.phone,
    userDisplayName: user.displayName,
    attestationType: "none",
    excludeCredentials: existing.map((c) => ({
      id: c.id as Base64URLString,
      transports: c.transports as AuthenticatorTransportFuture[] | undefined,
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "required",
    },
  });

  const challengeId = await storeChallenge(options.challenge, "REGISTER", user.id);
  return { challengeId, options };
}

export async function finishRegistration(
  user: User,
  challengeId: string,
  response: RegistrationResponseJSON,
): Promise<PasskeyCredential> {
  const repo = await getRepo();
  const db = await repo.loadAll();
  const challenge = db.webauthnChallenges.find(
    (c) =>
      c.id === challengeId &&
      c.purpose === "REGISTER" &&
      c.userId === user.id &&
      !c.consumedAt &&
      Date.parse(c.expiresAt) > Date.now(),
  );
  if (!challenge) throw new Error("Registration challenge not found or expired");

  const { rpID, origin } = rpConfig();
  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge: challenge.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  });

  if (!verification.verified) throw new Error("Passkey registration could not be verified");

  const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
  const record: PasskeyCredential = {
    id: credential.id,
    userId: user.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: credential.transports,
    deviceType: credentialDeviceType,
    backedUp: credentialBackedUp,
    createdAt: new Date().toISOString(),
  };

  await repo.transaction(async (tx) => {
    await tx.insert("passkeyCredentials", record);
    await tx.update("webauthnChallenges", challenge.id, {
      consumedAt: new Date().toISOString(),
    });
  });

  return record;
}

export async function startAuthentication(input: {
  phone: string;
}): Promise<{
  challengeId: string;
  options: PublicKeyCredentialRequestOptionsJSON;
}> {
  const phone = normalisePhone(input.phone);
  const repo = await getRepo();
  const db = await repo.loadAll();
  const user = db.users.find((u) => u.phone === phone && u.status === "ACTIVE");
  if (!user) throw new Error("No passkey is available for that number");

  const credentials = db.passkeyCredentials.filter((c) => c.userId === user.id);
  if (credentials.length === 0) throw new Error("No passkey is available for that number");

  const { rpID } = rpConfig();
  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials: credentials.map((c) => ({
      id: c.id as Base64URLString,
      transports: c.transports as AuthenticatorTransportFuture[] | undefined,
    })),
    userVerification: "required",
  });

  const challengeId = await storeChallenge(options.challenge, "LOGIN", user.id);
  return { challengeId, options };
}

export async function finishAuthentication(
  challengeId: string,
  response: AuthenticationResponseJSON,
): Promise<{ userId: string; credentialId: string }> {
  const repo = await getRepo();
  const db = await repo.loadAll();
  const challenge = db.webauthnChallenges.find(
    (c) =>
      c.id === challengeId &&
      c.purpose === "LOGIN" &&
      !c.consumedAt &&
      Date.parse(c.expiresAt) > Date.now(),
  );
  if (!challenge?.userId) throw new Error("Authentication challenge not found or expired");

  const credential = db.passkeyCredentials.find(
    (c) => c.id === response.id && c.userId === challenge.userId,
  );
  if (!credential) throw new Error("Unknown passkey");

  const { rpID, origin } = rpConfig();
  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challenge.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: toCredential(credential),
    requireUserVerification: true,
  });

  if (!verification.verified) throw new Error("Passkey sign-in could not be verified");

  await repo.transaction(async (tx) => {
    await tx.update("passkeyCredentials", credential.id, {
      counter: verification.authenticationInfo.newCounter,
      lastUsedAt: new Date().toISOString(),
    });
    await tx.update("webauthnChallenges", challenge.id, {
      consumedAt: new Date().toISOString(),
    });
  });

  return { userId: challenge.userId, credentialId: credential.id };
}
