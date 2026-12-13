import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { config } from "../../config.js";

export type AccessPayload = { sub: string; role: "USER" | "ADMIN" };

export function createAccessToken(payload: AccessPayload): string {
  return jwt.sign(payload, config.JWT_ACCESS_SECRET, { expiresIn: "15m" });
}

export function verifyAccessToken(token: string): AccessPayload {
  const payload = jwt.verify(token, config.JWT_ACCESS_SECRET);
  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    (payload.role !== "USER" && payload.role !== "ADMIN")
  ) {
    throw new Error("INVALID_ACCESS_TOKEN");
  }
  return { sub: payload.sub, role: payload.role };
}

export function createRefreshToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
