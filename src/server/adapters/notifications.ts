import type { Notification, NotificationService } from "@/domain/integrations";

export class ConsoleNotificationService implements NotificationService {
  readonly sent: Notification[] = [];

  async send(notification: Notification): Promise<void> {
    this.sent.push(notification);
    // Intentionally not using a logger that could leak PII in production.
    console.info(
      `[notify:${notification.channel}] template=${notification.template} to=${mask(notification.to)}`,
    );
  }
}

function mask(value: string): string {
  if (value.includes("@")) {
    const [name, domain] = value.split("@");
    return `${name?.slice(0, 2) ?? ""}***@${domain ?? ""}`;
  }
  return `***${value.slice(-3)}`;
}

let instance: NotificationService | null = null;

export function notifications(): NotificationService {
  if (!instance) instance = new ConsoleNotificationService();
  return instance;
}
