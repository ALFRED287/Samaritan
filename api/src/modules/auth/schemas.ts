import { z } from "zod";
import { passwordSchema } from "./password.js";

export const registerSchema = z.object({
  fullName: z.string().trim().min(1).max(100),
  phone: z.string().min(1),
  email: z.string().email().optional(),
  password: passwordSchema,
});

export const verifyPhoneSchema = z.object({
  phone: z.string().min(1),
  code: z.string().regex(/^\d{6}$/),
});

export const resendOtpSchema = z.object({
  phone: z.string().min(1),
  purpose: z.enum(["PHONE_VERIFY", "PASSWORD_RESET"]),
});

export const loginSchema = z.object({
  phone: z.string().min(1),
  password: z.string().min(1),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(32),
});

export const logoutSchema = refreshSchema;

export const forgotPasswordSchema = z.object({
  phone: z.string().min(1),
});

export const resetPasswordSchema = z.object({
  phone: z.string().min(1),
  code: z.string().regex(/^\d{6}$/),
  newPassword: passwordSchema,
});

export const googleSchema = z.object({ idToken: z.string().min(20) });
export const facebookSchema = z.object({ accessToken: z.string().min(20) });
