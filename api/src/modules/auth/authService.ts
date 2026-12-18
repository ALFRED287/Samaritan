import { Prisma } from "@prisma/client";
import { prisma } from "../../db.js";
import { conflict, unauthorized, badRequest, tooManyRequests } from "../../errors.js";
import { normalizePhone } from "./phone.js";
import { hashPassword, verifyPassword } from "./password.js";
import { createAccessToken, createRefreshToken, hashToken } from "./tokens.js";
import { createOtpCode, hashOtp } from "./otp.js";
import type { SmsProvider } from "./sms.js";

export const publicUser = (user: {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  role: "USER" | "ADMIN";
  phoneVerifiedAt: Date | null;
  status: "ACTIVE" | "SUSPENDED";
  createdAt: Date;
  updatedAt: Date;
}) => ({
  id: user.id,
  fullName: user.fullName,
  phone: user.phone,
  email: user.email,
  role: user.role,
  phoneVerifiedAt: user.phoneVerifiedAt,
  status: user.status,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

async function createOtp(
  userId: string,
  purpose: "PHONE_VERIFY" | "PASSWORD_RESET",
  sms: SmsProvider,
  phone: string,
) {
  const code = createOtpCode();
  await prisma.otpCode.create({
    data: {
      userId,
      codeHash: hashOtp(code),
      purpose,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    },
  });
  await sms.send(phone, `Your Samaritan verification code is ${code}`);
}

export function createAuthService(sms: SmsProvider) {
  return {
    async register(input: {
      fullName: string;
      phone: string;
      email?: string;
      password: string;
    }) {
      let phone: string;
      try {
        phone = normalizePhone(input.phone);
      } catch {
        throw badRequest("INVALID_PHONE", "Invalid phone number");
      }

      try {
        const user = await prisma.user.create({
          data: {
            fullName: input.fullName,
            phone,
            email: input.email,
            passwordHash: await hashPassword(input.password),
          },
        });
        await createOtp(user.id, "PHONE_VERIFY", sms, phone);
        return publicUser(user);
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          throw conflict("USER_EXISTS", "A user with that phone or email already exists");
        }
        throw error;
      }
    },

    async verifyPhone(phoneInput: string, code: string) {
      let phone: string;
      try {
        phone = normalizePhone(phoneInput);
      } catch {
        throw badRequest("INVALID_PHONE", "Invalid phone number");
      }
      const user = await prisma.user.findUnique({ where: { phone } });
      if (!user) throw badRequest("INVALID_OTP", "Invalid or expired verification code");
      const otp = await prisma.otpCode.findFirst({
        where: {
          userId: user.id,
          purpose: "PHONE_VERIFY",
          consumedAt: null,
        },
        orderBy: { createdAt: "desc" },
      });
      if (!otp || otp.expiresAt <= new Date()) {
        throw badRequest("INVALID_OTP", "Invalid or expired verification code");
      }
      if (otp.attempts >= 5) {
        throw tooManyRequests("OTP_ATTEMPTS_EXCEEDED", "Too many verification attempts");
      }
      if (otp.codeHash !== hashOtp(code)) {
        await prisma.otpCode.update({
          where: { id: otp.id },
          data: { attempts: { increment: 1 } },
        });
        throw badRequest("INVALID_OTP", "Invalid or expired verification code");
      }
      await prisma.$transaction([
        prisma.otpCode.update({
          where: { id: otp.id },
          data: { consumedAt: new Date() },
        }),
        prisma.user.update({
          where: { id: user.id },
          data: { phoneVerifiedAt: new Date() },
        }),
      ]);
      return { verified: true };
    },

    async resendOtp(phoneInput: string, purpose: "PHONE_VERIFY" | "PASSWORD_RESET") {
      let phone: string;
      try {
        phone = normalizePhone(phoneInput);
      } catch {
        throw badRequest("INVALID_PHONE", "Invalid phone number");
      }
      const user = await prisma.user.findUnique({ where: { phone } });
      if (!user) return { sent: true };
      const latest = await prisma.otpCode.findFirst({
        where: { userId: user.id, purpose, consumedAt: null },
        orderBy: { createdAt: "desc" },
      });
      if (latest && Date.now() - latest.createdAt.getTime() < 60_000) {
        throw tooManyRequests("OTP_COOLDOWN", "Please wait before requesting another code");
      }
      await createOtp(user.id, purpose, sms, phone);
      return { sent: true };
    },

    async login(phoneInput: string, password: string) {
      let phone: string;
      try {
        phone = normalizePhone(phoneInput);
      } catch {
        throw unauthorized("INVALID_CREDENTIALS", "Invalid phone or password");
      }
      const user = await prisma.user.findUnique({ where: { phone } });
      const loginError = unauthorized("INVALID_CREDENTIALS", "Invalid phone or password");
      if (!user || !user.passwordHash || !(await verifyPassword(user.passwordHash, password))) throw loginError;
      if (!user.phoneVerifiedAt) throw unauthorized("PHONE_NOT_VERIFIED", "Phone number is not verified");
      if (user.status !== "ACTIVE") throw unauthorized("ACCOUNT_SUSPENDED", "Account is suspended");

      const refreshToken = createRefreshToken();
      await prisma.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(refreshToken),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });
      return {
        accessToken: createAccessToken({ sub: user.id, role: user.role }),
        refreshToken,
        user: publicUser(user),
      };
    },

    async refresh(refreshToken: string) {
      const oldHash = hashToken(refreshToken);
      const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: oldHash } });
      if (!stored) throw unauthorized("INVALID_REFRESH_TOKEN", "Invalid refresh token");
      if (stored.revokedAt) {
        await prisma.refreshToken.updateMany({
          where: { userId: stored.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        throw unauthorized("INVALID_REFRESH_TOKEN", "Invalid refresh token");
      }
      if (stored.expiresAt <= new Date()) throw unauthorized("INVALID_REFRESH_TOKEN", "Invalid refresh token");
      const user = await prisma.user.findUnique({ where: { id: stored.userId } });
      if (!user || user.status !== "ACTIVE") throw unauthorized("INVALID_REFRESH_TOKEN", "Invalid refresh token");

      const newToken = createRefreshToken();
      const now = new Date();
      const rotated = await prisma.$transaction(async (transaction) => {
        const revoked = await transaction.refreshToken.updateMany({
          where: {
            id: stored.id,
            revokedAt: null,
            expiresAt: { gt: now },
          },
          data: { revokedAt: now },
        });

        if (revoked.count !== 1) {
          const current = await transaction.refreshToken.findUnique({
            where: { id: stored.id },
          });
          if (current?.revokedAt) {
            await transaction.refreshToken.updateMany({
              where: { userId: user.id, revokedAt: null },
              data: { revokedAt: now },
            });
          }
          return false;
        }

        await transaction.refreshToken.create({
          data: {
            userId: user.id,
            tokenHash: hashToken(newToken),
            expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
          },
        });
        return true;
      });
      if (!rotated) {
        throw unauthorized("INVALID_REFRESH_TOKEN", "Invalid refresh token");
      }
      return {
        accessToken: createAccessToken({ sub: user.id, role: user.role }),
        refreshToken: newToken,
        user: publicUser(user),
      };
    },

    async logout(refreshToken: string) {
      await prisma.refreshToken.updateMany({
        where: { tokenHash: hashToken(refreshToken), revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return { loggedOut: true };
    },

    async forgotPassword(phoneInput: string) {
      let phone: string;
      try {
        phone = normalizePhone(phoneInput);
      } catch {
        return { sent: true };
      }
      const user = await prisma.user.findUnique({ where: { phone } });
      if (user) await createOtp(user.id, "PASSWORD_RESET", sms, phone);
      return { sent: true };
    },

    async resetPassword(phoneInput: string, code: string, newPassword: string) {
      let phone: string;
      try {
        phone = normalizePhone(phoneInput);
      } catch {
        throw badRequest("INVALID_OTP", "Invalid or expired reset code");
      }
      const user = await prisma.user.findUnique({ where: { phone } });
      if (!user) throw badRequest("INVALID_OTP", "Invalid or expired reset code");
      const otp = await prisma.otpCode.findFirst({
        where: { userId: user.id, purpose: "PASSWORD_RESET", consumedAt: null },
        orderBy: { createdAt: "desc" },
      });
      if (!otp || otp.expiresAt <= new Date()) {
        throw badRequest("INVALID_OTP", "Invalid or expired reset code");
      }
      if (otp.attempts >= 5) {
        throw tooManyRequests("OTP_ATTEMPTS_EXCEEDED", "Too many reset attempts");
      }
      if (otp.codeHash !== hashOtp(code)) {
        await prisma.otpCode.update({
          where: { id: otp.id },
          data: { attempts: { increment: 1 } },
        });
        throw badRequest("INVALID_OTP", "Invalid or expired reset code");
      }
      await prisma.$transaction([
        prisma.otpCode.update({ where: { id: otp.id }, data: { consumedAt: new Date() } }),
        prisma.user.update({
          where: { id: user.id },
          data: { passwordHash: await hashPassword(newPassword) },
        }),
        prisma.refreshToken.updateMany({
          where: { userId: user.id, revokedAt: null },
          data: { revokedAt: new Date() },
        }),
      ]);
      return { reset: true };
    },
  };
}
