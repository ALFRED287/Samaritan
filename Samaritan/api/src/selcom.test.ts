import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { createCallbackDigest, SelcomClient, type SelcomCallback } from "./selcom";

const apiKey = "test-api-key";
const apiSecret = "test-api-secret";

function callback(): SelcomCallback {
  return {
    transid: "TX-123",
    order_id: "a6fe2ccb-49e3-48ef-9664-680a3be0ca7a",
    reference: "SEL-123",
    result: "SUCCESS",
    resultcode: "000",
    payment_status: "COMPLETED",
  };
}

test("accepts a correctly signed, recent Selcom callback", () => {
  const now = Date.now();
  const timestamp = new Date(now).toISOString();
  const client = new SelcomClient("https://selcom.example", apiKey, apiSecret, "vendor");
  const fields = callback();

  assert.deepEqual(
    client.verifyCallback(
      fields,
      {
        authorization: `SELCOM ${Buffer.from(apiKey).toString("base64")}`,
        digestMethod: "HS256",
        digest: createCallbackDigest(apiSecret, timestamp, fields),
        timestamp,
        signedFields:
          "transid,order_id,reference,result,resultcode,payment_status",
      },
      now,
    ),
    fields,
  );
});

test("rejects altered, unsigned, and stale Selcom callbacks", () => {
  const now = Date.now();
  const timestamp = new Date(now).toISOString();
  const client = new SelcomClient("https://selcom.example", apiKey, apiSecret, "vendor");
  const fields = callback();
  const headers = {
    authorization: `SELCOM ${Buffer.from(apiKey).toString("base64")}`,
    digestMethod: "HS256",
    digest: createCallbackDigest(apiSecret, timestamp, fields),
    timestamp,
    signedFields: "transid,order_id,reference,result,resultcode,payment_status",
  };

  assert.equal(
    client.verifyCallback({ ...fields, result: "FAIL" }, headers, now),
    null,
  );
  assert.equal(
    client.verifyCallback(fields, { ...headers, digest: "invalid" }, now),
    null,
  );
  assert.equal(
    client.verifyCallback(fields, headers, now + 6 * 60 * 1000),
    null,
  );
});

test("creates a signed TZS checkout using the merchant vendor ID", async () => {
  const client = new SelcomClient(
    "https://selcom.example",
    apiKey,
    apiSecret,
    "merchant-vendor",
  );
  const originalFetch = globalThis.fetch;
  let capturedUrl = "";
  let capturedInit: RequestInit | undefined;
  globalThis.fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response(
      JSON.stringify({
        result: "SUCCESS",
        resultcode: "000",
        data: [
          {
            payment_gateway_url: Buffer.from(
              "https://checkout.selcom.example/order",
            ).toString("base64"),
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  try {
    const checkoutUrl = await client.createCheckout({
      orderId: callback().order_id,
      amount: 5000,
      donorName: null,
      donorPhone: "255712345678",
      donorEmail: "donor@example.com",
      webhookUrl: "https://api.example.com/api/payments/selcom/callback",
    });

    assert.equal(checkoutUrl, "https://checkout.selcom.example/order");
    assert.equal(
      capturedUrl,
      "https://selcom.example/v1/checkout/create-order-minimal",
    );
    const headers = capturedInit?.headers as Record<string, string>;
    const fields = JSON.parse(String(capturedInit?.body)) as Record<string, string | number>;
    const timestamp = headers.Timestamp;
    const signingString = [
      `timestamp=${timestamp}`,
      ...Object.entries(fields).map(([key, value]) => `${key}=${value}`),
    ].join("&");
    const expectedDigest = createHmac("sha256", apiSecret)
      .update(signingString)
      .digest("base64");

    assert.equal(fields.vendor, "merchant-vendor");
    assert.equal(fields.amount, 5000);
    assert.equal(headers.Digest, expectedDigest);
    assert.equal(headers["Signed-Fields"], Object.keys(fields).join(","));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
