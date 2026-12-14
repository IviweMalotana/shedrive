/**
 * SMS delivery. The console sender is for development only; it never logs the
 * code. The API returns the code in dev so you can test without an SMS account.
 */

export interface SmsSender {
  send(to: string, message: string): Promise<void>;
}

class ConsoleSmsSender implements SmsSender {
  async send(to: string, message: string): Promise<void> {
    console.info(`[sms] to=***${to.slice(-4)} chars=${message.length}`);
  }
}

class HttpSmsSender implements SmsSender {
  constructor(
    private url: string,
    private apiKey: string,
  ) {}

  async send(to: string, message: string): Promise<void> {
    const response = await fetch(this.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({ to, message }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`SMS provider returned ${response.status}`);
  }
}

let instance: SmsSender | null = null;

export function smsSender(): SmsSender {
  if (!instance) {
    const url = process.env.SMS_HTTP_URL;
    const key = process.env.SMS_HTTP_API_KEY;
    instance = url && key ? new HttpSmsSender(url, key) : new ConsoleSmsSender();
  }
  return instance;
}
