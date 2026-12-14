import { MockAttorneyEscrow } from "./escrowMock";
import { HttpAttorneyEscrow } from "./escrowHttp";
import type { AttorneyEscrowAdapter } from "@/domain/integrations";

let instance: AttorneyEscrowAdapter | null = null;

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required when ESCROW_MODE=http`);
  return value;
}

export function attorneyEscrow(): AttorneyEscrowAdapter {
  if (!instance) {
    if (process.env.ESCROW_MODE === "http") {
      instance = new HttpAttorneyEscrow({
        baseUrl: required("ESCROW_BASE_URL"),
        apiKey: required("ESCROW_API_KEY"),
      });
    } else {
      instance = new MockAttorneyEscrow();
    }
  }
  return instance;
}
