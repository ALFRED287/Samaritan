export interface SmsProvider {
  send(phone: string, message: string): Promise<void>;
}

export class ConsoleSmsProvider implements SmsProvider {
  async send(phone: string, message: string): Promise<void> {
    if (process.env.NODE_ENV === "production") return;
    console.log(`[SMS] ${phone}: ${message}`);
  }
}
