import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const checkoutResponseSchema = z.object({
  result: z.string(),
  resultcode: z.string(),
  data: z.array(
    z.object({
      payment_gateway_url: z.string(),
    }),
  ),
});

const callbackFields = [
  "transid",
  "order_id",
  "reference",
  "result",
  "resultcode",
  "payment_status",
] as const;

export type SelcomCallback = Record<(typeof callbackFields)[number], string>;

export type CheckoutInput = {
  orderId: string;
  amount: number;
  donorName: string | null;
  donorPhone: string;
  donorEmail: string;
  webhookUrl: string;
};

function signatureFor(
  secret: string,
  timestamp: string,
  fields: Record<string, string>,
  signedFields: readonly string[],
): string {
  const signingString = [
    `timestamp=${timestamp}`,
    ...signedFields.map((field) => `${field}=${fields[field]}`),
  ].join("&");
  return createHmac("sha256", secret).update(signingString).digest("base64");
}

function encodeUrl(url: string): string {
  return Buffer.from(url).toString("base64");
}

function decodeUrl(encoded: string): string {
  return Buffer.from(encoded, "base64").toString("utf8");
}

export class SelcomClient {
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
    private readonly apiSecret: string,
    private readonly vendor: string,
  ) {}

  get isConfigured(): boolean {
    return Boolean(this.baseUrl && this.apiKey && this.apiSecret && this.vendor);
  }

  async createCheckout(input: CheckoutInput): Promise<string> {
    if (!this.isConfigured) {
      throw new Error("Selcom checkout is not configured");
    }

    const fields: Record<string, string | number> = {
      vendor: this.vendor,
      order_id: input.orderId,
      buyer_email: input.donorEmail,
      buyer_name: input.donorName ?? "Anonymous",
      buyer_phone: input.donorPhone,
      amount: input.amount,
      currency: "TZS",
      webhook: encodeUrl(input.webhookUrl),
      buyer_remarks: "Donation",
      merchant_remarks: "Samaritan campaign donation",
      no_of_items: 1,
    };

    const timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, "+00:00");
    const signedFields = Object.keys(fields);
    const signedValues = Object.fromEntries(
      Object.entries(fields).map(([key, value]) => [key, String(value)]),
    );
    const digest = signatureFor(
      this.apiSecret,
      timestamp,
      signedValues,
      signedFields,
    );
    const response = await fetch(
      new URL("/v1/checkout/create-order-minimal", this.baseUrl),
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `SELCOM ${Buffer.from(this.apiKey, "ascii").toString("base64")}`,
          "Digest-Method": "HS256",
          Digest: digest,
          Timestamp: timestamp,
          "Signed-Fields": signedFields.join(","),
        },
        body: JSON.stringify(fields),
        signal: AbortSignal.timeout(15_000),
      },
    );

    if (!response.ok) {
      throw new Error(`Selcom checkout request failed (${response.status})`);
    }

    const parsed = checkoutResponseSchema.safeParse(await response.json());
    if (!parsed.success || parsed.data.result !== "SUCCESS" || parsed.data.resultcode !== "000") {
      throw new Error("Selcom did not accept the checkout request");
    }

    const paymentUrl = decodeUrl(parsed.data.data[0]?.payment_gateway_url ?? "");
    const parsedUrl = new URL(paymentUrl);
    if (parsedUrl.protocol !== "https:") {
      throw new Error("Selcom returned an invalid checkout URL");
    }

    return paymentUrl;
  }

  verifyCallback(
    callback: unknown,
    headers: {
      authorization?: string;
      digestMethod?: string;
      digest?: string;
      timestamp?: string;
      signedFields?: string;
    },
    now = Date.now(),
  ): SelcomCallback | null {
    if (!this.isConfigured) {
      return null;
    }

    const values = z
      .object({
        transid: z.string().min(1),
        order_id: z.string().uuid(),
        reference: z.string().min(1),
        result: z.string().min(1),
        resultcode: z.string().min(1),
        payment_status: z.string().min(1),
      })
      .safeParse(callback);

    if (
      !values.success ||
      headers.authorization !==
        `SELCOM ${Buffer.from(this.apiKey, "ascii").toString("base64")}` ||
      headers.digestMethod !== "HS256" ||
      !headers.timestamp ||
      !headers.digest ||
      headers.signedFields !== callbackFields.join(",")
    ) {
      return null;
    }

    const timestampMs = Date.parse(headers.timestamp);
    if (!Number.isFinite(timestampMs) || Math.abs(now - timestampMs) > 5 * 60 * 1000) {
      return null;
    }

    const expected = Buffer.from(
      signatureFor(
        this.apiSecret,
        headers.timestamp,
        values.data,
        callbackFields,
      ),
      "base64",
    );
    const provided = Buffer.from(headers.digest, "base64");
    if (
      expected.length !== provided.length ||
      !timingSafeEqual(expected, provided)
    ) {
      return null;
    }

    return values.data;
  }
}

export function createCallbackDigest(
  secret: string,
  timestamp: string,
  callback: SelcomCallback,
): string {
  return signatureFor(secret, timestamp, callback, callbackFields);
}
