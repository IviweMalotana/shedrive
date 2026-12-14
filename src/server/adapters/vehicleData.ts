import { HttpVehicleDataProvider } from "./vehicleBureau";
import type {
  VehicleDataProvider,
  VehicleLookupRequest,
  VehicleLookupResult,
} from "@/domain/integrations";

/**
 * Deterministic mock for TransUnion Auto / Lightstone / CheckSure.
 *
 * Seed convention: put a token in the VIN to force a flag.
 *   ...STOLEN...   -> stolen
 *   ...SALVAGE...  -> write-off
 *   ...FINANCE...  -> encumbrance
 *   ...CLOCKED...  -> odometer rollback
 */
export class MockVehicleDataProvider implements VehicleDataProvider {
  readonly name = "mock-vehicle-data";

  async lookup(request: VehicleLookupRequest): Promise<VehicleLookupResult> {
    const vin = request.vin.toUpperCase();
    const value = 180_000 + (vin.length * 7_500);
    return {
      provider: this.name,
      reference: `vh_${vin.slice(-6)}`,
      vinMatch: !vin.includes("MISMATCH"),
      engineNumberMatch: !vin.includes("ENGINEMISMATCH"),
      stolen: vin.includes("STOLEN"),
      writeOff: vin.includes("SALVAGE"),
      encumbrance: vin.includes("FINANCE"),
      odometerRollback: vin.includes("CLOCKED"),
      previousOwners: 1 + (vin.length % 3),
      marketValueCents: value * 100,
      notes: ["Mock report. Replace with a licensed bureau integration."],
      checkedAt: new Date().toISOString(),
    };
  }
}

let instance: VehicleDataProvider | null = null;

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required when VEHICLE_DATA_PROVIDER=http`);
  return value;
}

export function vehicleDataProvider(): VehicleDataProvider {
  if (!instance) {
    if (process.env.VEHICLE_DATA_PROVIDER === "http") {
      instance = new HttpVehicleDataProvider({
        baseUrl: required("VEHICLE_DATA_BASE_URL"),
        apiKey: required("VEHICLE_DATA_API_KEY"),
        path: process.env.VEHICLE_DATA_PATH,
      });
    } else {
      instance = new MockVehicleDataProvider();
    }
  }
  return instance;
}
