import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createAuthService } from "./authService.js";
import { ConsoleSmsProvider } from "./sms.js";
import {
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyPhoneSchema,
} from "./schemas.js";

const sms = new ConsoleSmsProvider();
const auth = createAuthService(sms);
const otpLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 });

export const authRouter = Router();

authRouter.post("/register", otpLimit, async (request, response) => {
  const input = registerSchema.parse(request.body);
  const user = await auth.register(input);
  response.status(201).json({ user });
});

authRouter.post("/verify-phone", otpLimit, async (request, response) => {
  const input = verifyPhoneSchema.parse(request.body);
  response.json(await auth.verifyPhone(input.phone, input.code));
});

authRouter.post("/resend-otp", otpLimit, async (request, response) => {
  const input = resendOtpSchema.parse(request.body);
  response.json(await auth.resendOtp(input.phone, input.purpose));
});

authRouter.post("/login", otpLimit, async (request, response) => {
  const input = loginSchema.parse(request.body);
  response.json(await auth.login(input.phone, input.password));
});

authRouter.post("/refresh", otpLimit, async (request, response) => {
  const input = refreshSchema.parse(request.body);
  response.json(await auth.refresh(input.refreshToken));
});

authRouter.post("/logout", async (request, response) => {
  const input = logoutSchema.parse(request.body);
  response.json(await auth.logout(input.refreshToken));
});

authRouter.post("/forgot-password", otpLimit, async (request, response) => {
  const input = forgotPasswordSchema.parse(request.body);
  response.json(await auth.forgotPassword(input.phone));
});

authRouter.post("/reset-password", otpLimit, async (request, response) => {
  const input = resetPasswordSchema.parse(request.body);
  response.json(await auth.resetPassword(input.phone, input.code, input.newPassword));
});
