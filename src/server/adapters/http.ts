/**
 * Minimal HTTP client with timeout and bounded retries.
 * No vendor SDKs: adapters own their request/response mapping.
 */

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export interface RequestOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function request<T>(
  method: "GET" | "POST",
  url: string,
  body: unknown,
  options: RequestOptions,
): Promise<T> {
  const { headers = {}, timeoutMs = 10_000, retries = 2 } = options;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method,
        headers: { "content-type": "application/json", ...headers },
        body: method === "POST" ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const text = await response.text();
      const parsed = text.length > 0 ? (JSON.parse(text) as unknown) : null;

      if (!response.ok) {
        // Do not retry 4xx: the request is wrong, not transient.
        if (response.status < 500) {
          throw new HttpError(`${method} ${url} failed`, response.status, parsed);
        }
        throw new HttpError(`${method} ${url} failed`, response.status, parsed);
      }
      return parsed as T;
    } catch (error) {
      lastError = error;
      const retryable =
        !(error instanceof HttpError) || error.status >= 500;
      if (!retryable || attempt === retries) throw error;
      await sleep(250 * 2 ** attempt);
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed");
}

export function postJson<T>(url: string, body: unknown, options: RequestOptions = {}): Promise<T> {
  return request<T>("POST", url, body, options);
}

export function getJson<T>(url: string, options: RequestOptions = {}): Promise<T> {
  return request<T>("GET", url, undefined, options);
}
