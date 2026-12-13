import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "../src/config.js";
import { prisma } from "../src/db.js";
import { requireAuth, requireRole } from "../src/middleware/requireAuth.js";
import { createApp } from "../src/app.js";

const app = createApp();
const smsOutput = vi.spyOn(console, "log").mockImplementation(() => undefined);
const password = "Password1";

function latestOtp(): string {
  const message = smsOutput.mock.calls.at(-1)?.[0];
  const code = typeof message === "string" ? message.match(/(\d{6})$/)?.[1] : undefined;
  if (!code) throw new Error("ConsoleSmsProvider did not log an OTP in test mode");
  return code;
}

async function register(
  overrides: Partial<{
    fullName: string;
    phone: string;
    email: string;
    password: string;
  }> = {},
) {
  return request(app).post("/auth/register").send({
    fullName: "Asha M.",
    phone: "0712345678",
    email: "asha@example.com",
    password,
    ...overrides,
  });
}

async function registerAndVerify(
  overrides: Partial<{ phone: string; email: string; password: string }> = {},
) {
  const registration = await register(overrides);
  expect(registration.status).toBe(201);
  const user = registration.body.user as { id: string; phone: string };
  const verification = await request(app)
    .post("/auth/verify-phone")
    .send({ phone: user.phone, code: latestOtp() });
  expect(verification.status).toBe(200);
  return user;
}

async function login(phone = "0712345678", loginPassword = password) {
  return request(app).post("/auth/login").send({ phone, password: loginPassword });
}

beforeEach(() => {
  smsOutput.mockClear();
});

describe("authentication API", () => {
  describe("registration", () => {
    it("creates a user, normalizes the phone, and sends a verification OTP", async () => {
      const response = await register();

      expect(response.status).toBe(201);
      expect(response.body.user.phone).toBe("+255712345678");
      expect(response.body.user).not.toHaveProperty("passwordHash");
      expect(latestOtp()).toMatch(/^\d{6}$/);
      await expect(
        prisma.user.findUnique({ where: { id: response.body.user.id } }),
      ).resolves.toMatchObject({ phoneVerifiedAt: null });
    });

    it("rejects duplicate phone and duplicate email with 409", async () => {
      await register();
      const duplicatePhone = await register({ email: "another@example.com" });
      const duplicateEmail = await register({ phone: "0712345679" });

      expect(duplicatePhone.status).toBe(409);
      expect(duplicateEmail.status).toBe(409);
      expect(duplicateEmail.body.error.code).toBe("USER_EXISTS");
    });

    it("rejects weak passwords and invalid phone numbers", async () => {
      const weakPassword = await register({ password: "password" });
      const invalidPhone = await register({ phone: "123" });

      expect(weakPassword.status).toBe(400);
      expect(invalidPhone.status).toBe(400);
      expect(invalidPhone.body.error.code).toBe("INVALID_PHONE");
    });
  });

  describe("OTP verification", () => {
    it("verifies the phone and rejects an incorrect code", async () => {
      await register();
      const code = latestOtp();
      const wrongCode = code === "000000" ? "000001" : "000000";
      const wrongResponse = await request(app)
        .post("/auth/verify-phone")
        .send({ phone: "0712345678", code: wrongCode });
      const response = await request(app)
        .post("/auth/verify-phone")
        .send({ phone: "0712345678", code });

      expect(wrongResponse.status).toBe(400);
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ verified: true });
    });

    it("rejects expired OTPs and stops accepting after five attempts", async () => {
      const expiredUser = await register();
      const expiredCode = latestOtp();
      await prisma.otpCode.updateMany({
        where: { userId: expiredUser.body.user.id },
        data: { expiresAt: new Date(Date.now() - 1_000) },
      });
      const expired = await request(app)
        .post("/auth/verify-phone")
        .send({ phone: "0712345678", code: expiredCode });
      expect(expired.status).toBe(400);

      await prisma.otpCode.deleteMany();
      await prisma.user.deleteMany();
      await register();
      const code = latestOtp();
      const wrongCode = code === "000000" ? "000001" : "000000";
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const response = await request(app)
          .post("/auth/verify-phone")
          .send({ phone: "0712345678", code: wrongCode });
        expect(response.status).toBe(400);
      }
      const locked = await request(app)
        .post("/auth/verify-phone")
        .send({ phone: "0712345678", code });
      expect(locked.status).toBe(429);
      expect(locked.body.error.code).toBe("OTP_ATTEMPTS_EXCEEDED");
    });

    it("enforces the resend cooldown", async () => {
      await register();
      const response = await request(app)
        .post("/auth/resend-otp")
        .send({ phone: "0712345678", purpose: "PHONE_VERIFY" });

      expect(response.status).toBe(429);
      expect(response.body.error.code).toBe("OTP_COOLDOWN");
    });
  });

  describe("login and session tokens", () => {
    it("logs in verified users and returns access and refresh tokens", async () => {
      await registerAndVerify();
      const response = await login();

      expect(response.status).toBe(200);
      expect(response.body.accessToken).toBeTypeOf("string");
      expect(response.body.refreshToken).toBeTypeOf("string");
      expect(response.body.user).not.toHaveProperty("passwordHash");
    });

    it("returns the same 401 for a wrong password and an unknown phone", async () => {
      await registerAndVerify();
      const wrongPassword = await login("0712345678", "WrongPassword2");
      const unknownPhone = await login("0712345680");

      expect(wrongPassword.status).toBe(401);
      expect(unknownPhone.status).toBe(401);
      expect(unknownPhone.body).toEqual(wrongPassword.body);
    });

    it("rejects unverified and suspended users", async () => {
      const registration = await register();
      const unverified = await login();
      expect(unverified.status).toBe(401);
      expect(unverified.body.error.code).toBe("PHONE_NOT_VERIFIED");

      const user = registration.body.user as { id: string };
      const verification = await request(app)
        .post("/auth/verify-phone")
        .send({ phone: "0712345678", code: latestOtp() });
      expect(verification.status).toBe(200);
      await prisma.user.update({
        where: { id: user.id },
        data: { status: "SUSPENDED" },
      });
      const suspended = await login();
      expect(suspended.status).toBe(401);
      expect(suspended.body.error.code).toBe("ACCOUNT_SUSPENDED");
    });

    it("rotates refresh tokens and rejects the previous token", async () => {
      await registerAndVerify();
      const originalLogin = await login();
      const rotated = await request(app)
        .post("/auth/refresh")
        .send({ refreshToken: originalLogin.body.refreshToken });
      const oldToken = await request(app)
        .post("/auth/refresh")
        .send({ refreshToken: originalLogin.body.refreshToken });

      expect(rotated.status).toBe(200);
      expect(rotated.body.refreshToken).not.toBe(originalLogin.body.refreshToken);
      expect(oldToken.status).toBe(401);
    });

    it("revokes the entire token family when a rotated token is reused", async () => {
      await registerAndVerify();
      const originalLogin = await login();
      const rotated = await request(app)
        .post("/auth/refresh")
        .send({ refreshToken: originalLogin.body.refreshToken });
      await request(app)
        .post("/auth/refresh")
        .send({ refreshToken: originalLogin.body.refreshToken });
      const familyToken = await request(app)
        .post("/auth/refresh")
        .send({ refreshToken: rotated.body.refreshToken });

      expect(familyToken.status).toBe(401);
    });

    it("makes logout idempotent", async () => {
      await registerAndVerify();
      const session = await login();
      const logoutBody = { refreshToken: session.body.refreshToken };
      const first = await request(app).post("/auth/logout").send(logoutBody);
      const second = await request(app).post("/auth/logout").send(logoutBody);

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
      expect(second.body).toEqual({ loggedOut: true });
    });

    it("keeps forgot-password responses uniform and revokes sessions on reset", async () => {
      await registerAndVerify();
      const session = await login();
      const forgot = await request(app)
        .post("/auth/forgot-password")
        .send({ phone: "0712345678" });
      const code = latestOtp();
      const unknownForgot = await request(app)
        .post("/auth/forgot-password")
        .send({ phone: "0712345699" });
      const reset = await request(app)
        .post("/auth/reset-password")
        .send({ phone: "0712345678", code, newPassword: "NewPassword2" });
      const oldSession = await request(app)
        .post("/auth/refresh")
        .send({ refreshToken: session.body.refreshToken });

      expect(forgot.status).toBe(200);
      expect(unknownForgot.body).toEqual(forgot.body);
      expect(reset.status).toBe(200);
      expect(oldSession.status).toBe(401);
    });
  });

  describe("authorization and profile", () => {
    it("requires a valid, unexpired access token", async () => {
      const missing = await request(app).get("/users/me");
      const invalid = await request(app)
        .get("/users/me")
        .set("Authorization", "Bearer invalid");
      const expiredToken = jwt.sign(
        { sub: "missing-user", role: "USER", exp: Math.floor(Date.now() / 1000) - 1 },
        config.JWT_ACCESS_SECRET,
      );
      const expired = await request(app)
        .get("/users/me")
        .set("Authorization", `Bearer ${expiredToken}`);

      expect(missing.status).toBe(401);
      expect(invalid.status).toBe(401);
      expect(expired.status).toBe(401);
    });

    it("rejects the wrong role and supports reading/updating the profile", async () => {
      await registerAndVerify();
      const session = await login();
      const roleApp = express();
      roleApp.get("/admin", requireAuth, requireRole("ADMIN"), (_request, response) => {
        response.json({ ok: true });
      });
      const forbidden = await request(roleApp)
        .get("/admin")
        .set("Authorization", `Bearer ${session.body.accessToken}`);
      const profile = await request(app)
        .get("/users/me")
        .set("Authorization", `Bearer ${session.body.accessToken}`);
      const updated = await request(app)
        .patch("/users/me")
        .set("Authorization", `Bearer ${session.body.accessToken}`)
        .send({ fullName: "Asha Mohammed", email: "asha.new@example.com" });
      const phoneChange = await request(app)
        .patch("/users/me")
        .set("Authorization", `Bearer ${session.body.accessToken}`)
        .send({ phone: "0712345679" });

      expect(forbidden.status).toBe(403);
      expect(profile.status).toBe(200);
      expect(profile.body.user).not.toHaveProperty("passwordHash");
      expect(updated.status).toBe(200);
      expect(updated.body.user).toMatchObject({
        fullName: "Asha Mohammed",
        email: "asha.new@example.com",
      });
      expect(phoneChange.status).toBe(400);
    });
  });
});
