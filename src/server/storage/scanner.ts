export type ScanVerdict = "CLEAN" | "INFECTED" | "FAILED";

export interface ScanResult {
  clean: boolean;
  verdict: ScanVerdict;
  detail?: string;
}

export interface MalwareScanner {
  scan(bytes: Buffer, filename: string, mimeType: string): Promise<ScanResult>;
}

const EICAR = "EICAR-STANDARD-ANTIVIRUS-TEST-FILE";

/** Development scanner: recognises the EICAR test string, otherwise clean. */
export class MockMalwareScanner implements MalwareScanner {
  async scan(bytes: Buffer): Promise<ScanResult> {
    if (bytes.toString("latin1").includes(EICAR)) {
      return { clean: false, verdict: "INFECTED", detail: "EICAR test signature" };
    }
    return { clean: true, verdict: "CLEAN" };
  }
}

/**
 * Posts the file to a scanning service (ClamAV REST, VirusTotal proxy, or a
 * cloud malware-scanning endpoint). Fails closed: if the scanner is unreachable
 * the document is not accepted.
 */
export class HttpMalwareScanner implements MalwareScanner {
  constructor(
    private url: string,
    private apiKey?: string,
  ) {}

  async scan(bytes: Buffer, filename: string, mimeType: string): Promise<ScanResult> {
    try {
      const response = await fetch(this.url, {
        method: "POST",
        headers: {
          "content-type": "application/octet-stream",
          "x-filename": filename,
          "x-content-type": mimeType,
          ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}),
        },
        body: new Uint8Array(bytes),
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) {
        return { clean: false, verdict: "FAILED", detail: `Scanner returned ${response.status}` };
      }
      const body = (await response.json()) as { clean?: boolean; verdict?: string; detail?: string };
      if (body.clean === true || body.verdict === "CLEAN") {
        return { clean: true, verdict: "CLEAN" };
      }
      if (body.verdict === "INFECTED") {
        return { clean: false, verdict: "INFECTED", detail: body.detail };
      }
      return { clean: false, verdict: "FAILED", detail: body.detail ?? "Unrecognised scanner response" };
    } catch (error) {
      return {
        clean: false,
        verdict: "FAILED",
        detail: error instanceof Error ? error.message : "Scanner unreachable",
      };
    }
  }
}

let instance: MalwareScanner | null = null;

export function malwareScanner(): MalwareScanner {
  if (!instance) {
    const url = process.env.MALWARE_SCAN_URL;
    if (process.env.MALWARE_SCANNER === "http") {
      if (!url) throw new Error("MALWARE_SCAN_URL is required when MALWARE_SCANNER=http");
      instance = new HttpMalwareScanner(url, process.env.MALWARE_SCAN_API_KEY);
    } else {
      instance = new MockMalwareScanner();
    }
  }
  return instance;
}
