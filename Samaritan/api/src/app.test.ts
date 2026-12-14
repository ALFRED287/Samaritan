import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";
import { createApp } from "./app";
import { SelcomClient } from "./selcom";

test("rejects invalid donation amounts before database access", async () => {
  let campaignLookups = 0;
  const prisma = {
    campaign: {
      findFirst: async () => {
        campaignLookups += 1;
        return null;
      },
    },
  } as unknown as PrismaClient;
  const app = createApp(prisma, new SelcomClient("", "", "", ""));
  const server = app.listen(0);

  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const response = await fetch(`http://127.0.0.1:${address.port}/api/donations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        campaignId: "a6fe2ccb-49e3-48ef-9664-680a3be0ca7a",
        amount: "0",
        donorPhone: "255712345678",
        donorEmail: "donor@example.com",
      }),
    });

    assert.equal(response.status, 400);
    assert.equal(campaignLookups, 0);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
