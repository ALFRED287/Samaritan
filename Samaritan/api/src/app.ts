import express, { type ErrorRequestHandler } from "express";
import { z } from "zod";
import type { PrismaClient } from "@prisma/client";
import { SelcomClient } from "./selcom";

const donationSchema = z
  .object({
    campaignId: z.string().uuid(),
    amount: z
      .string()
      .regex(/^[1-9]\d*$/, "Amount must be a positive whole number of TZS")
      .refine((value) => Number.isSafeInteger(Number(value)), "Amount is too large"),
    donorName: z.string().trim().min(1).max(120).optional(),
    donorPhone: z
      .string()
      .trim()
      .transform((phone) => phone.replace(/[\s()+-]/g, ""))
      .refine((phone) => /^255\d{9}$/.test(phone), "Use a Tanzanian phone number"),
    donorEmail: z.string().trim().email().max(254),
  })
  .strict();

export function createApp(prisma: PrismaClient, selcom: SelcomClient) {
  const app = express();
  app.use(express.json({ limit: "16kb" }));

  app.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.post("/api/donations", async (request, response, next) => {
    const input = donationSchema.safeParse(request.body);
    if (!input.success) {
      response.status(400).json({ error: "Invalid donation details", details: input.error.flatten() });
      return;
    }

    const baseUrl = process.env.API_PUBLIC_URL;
    if (!baseUrl || !selcom.isConfigured) {
      response.status(503).json({ error: "Payment checkout is not configured" });
      return;
    }

    let webhookUrl: string;
    try {
      webhookUrl = new URL("/api/payments/selcom/callback", baseUrl).toString();
    } catch {
      response.status(503).json({ error: "Payment checkout is not configured" });
      return;
    }

    try {
      const campaign = await prisma.campaign.findFirst({
        where: { id: input.data.campaignId, status: "ACTIVE" },
        select: { id: true },
      });
      if (!campaign) {
        response.status(404).json({ error: "Active campaign not found" });
        return;
      }

      const donation = await prisma.donation.create({
        data: {
          campaignId: campaign.id,
          donorName: input.data.donorName ?? null,
          donorPhone: input.data.donorPhone,
          donorEmail: input.data.donorEmail,
          amount: BigInt(input.data.amount),
          provider: "SELCOM",
        },
        select: { id: true, amount: true, status: true },
      });

      const checkoutUrl = await selcom.createCheckout({
        orderId: donation.id,
        amount: Number(donation.amount),
        donorName: input.data.donorName ?? null,
        donorPhone: input.data.donorPhone,
        donorEmail: input.data.donorEmail,
        webhookUrl,
      });

      response.status(201).json({
        donation: {
          id: donation.id,
          amount: donation.amount.toString(),
          currency: "TZS",
          status: donation.status,
        },
        checkoutUrl,
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/payments/selcom/callback", async (request, response, next) => {
    const callback = selcom.verifyCallback(request.body, {
      authorization: request.header("authorization"),
      digestMethod: request.header("digest-method"),
      digest: request.header("digest"),
      timestamp: request.header("timestamp"),
      signedFields: request.header("signed-fields"),
    });

    if (!callback) {
      response.status(401).json({ error: "Invalid Selcom callback signature" });
      return;
    }

    try {
      if (
        callback.result !== "SUCCESS" ||
        callback.resultcode !== "000" ||
        callback.payment_status !== "COMPLETED"
      ) {
        response.json({ received: true });
        return;
      }

      await prisma.$transaction(async (transaction) => {
        const donation = await transaction.donation.findUnique({
          where: { id: callback.order_id },
          select: { id: true, campaignId: true, amount: true, status: true },
        });
        if (!donation || donation.status !== "PENDING") {
          return;
        }

        const updated = await transaction.donation.updateMany({
          where: { id: donation.id, status: "PENDING" },
          data: { status: "SUCCESS", providerRef: callback.reference },
        });
        if (updated.count === 1) {
          await transaction.campaign.update({
            where: { id: donation.campaignId },
            data: { raisedAmount: { increment: donation.amount } },
          });
          await transaction.ledgerEntry.create({
            data: {
              type: "DONATION",
              amount: donation.amount,
              refId: donation.id,
            },
          });
        }
      });

      response.json({ received: true });
    } catch (error) {
      next(error);
    }
  });

  const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    console.error("API request failed", error);
    response.status(502).json({ error: "The payment request could not be completed" });
  };
  app.use(errorHandler);

  return app;
}
