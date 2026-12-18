import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createAuthService } from "./authService.js";
import { ConsoleSmsProvider } from "./sms.js";
import { config } from "../../config.js";
import {
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  verifyPhoneSchema,
  facebookSchema,
  googleSchema,
} from "./schemas.js";
import { socialAuth } from "./socialAuth.js";

const sms = new ConsoleSmsProvider();
const auth = createAuthService(sms);
const createRateLimit = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.NODE_ENV === "test" ? 100 : 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).json({
        error: { code: "RATE_LIMITED", message: "Too many requests" },
      });
    },
  });
const registerLimit = createRateLimit();
const loginLimit = createRateLimit();
const otpLimit = createRateLimit();
const refreshLimit = createRateLimit();
const forgotLimit = createRateLimit();
const resetLimit = createRateLimit();
const socialLimit = createRateLimit();

export const authRouter = Router();

authRouter.post("/register", registerLimit, async (request, response) => {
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

authRouter.post("/login", loginLimit, async (request, response) => {
  const input = loginSchema.parse(request.body);
  response.json(await auth.login(input.phone, input.password));
});

authRouter.post("/refresh", refreshLimit, async (request, response) => {
  const input = refreshSchema.parse(request.body);
  response.json(await auth.refresh(input.refreshToken));
});

authRouter.post("/logout", async (request, response) => {
  const input = logoutSchema.parse(request.body);
  response.json(await auth.logout(input.refreshToken));
});

authRouter.post("/forgot-password", forgotLimit, async (request, response) => {
  const input = forgotPasswordSchema.parse(request.body);
  response.json(await auth.forgotPassword(input.phone));
});

authRouter.post("/reset-password", resetLimit, async (request, response) => {
  const input = resetPasswordSchema.parse(request.body);
  response.json(await auth.resetPassword(input.phone, input.code, input.newPassword));
});

authRouter.post("/google", socialLimit, async (request, response) => {
  const { idToken } = googleSchema.parse(request.body);
  response.json(await socialAuth.google(idToken));
});

authRouter.post("/facebook", socialLimit, async (request, response) => {
  const { accessToken } = facebookSchema.parse(request.body);
  response.json(await socialAuth.facebook(accessToken));
});
