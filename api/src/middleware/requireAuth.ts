import type { RequestHandler } from "express";
import { prisma } from "../db.js";
import { unauthorized, forbidden } from "../errors.js";
import { verifyAccessToken } from "../modules/auth/tokens.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authUser?: {
        id: string;
        role: "USER" | "ADMIN";
        status: "ACTIVE" | "SUSPENDED";
      };
    }
  }
}

export const requireAuth: RequestHandler = async (request, _response, next) => {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw unauthorized("UNAUTHORIZED", "Authentication required");
  }
  let payload;
  try {
    payload = verifyAccessToken(header.slice(7));
  } catch {
    throw unauthorized("UNAUTHORIZED", "Authentication required");
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || user.status !== "ACTIVE") {
    throw unauthorized("UNAUTHORIZED", "Authentication required");
  }
  request.authUser = { id: user.id, role: user.role, status: user.status };
  next();
};

export const requireRole =
  (...roles: Array<"USER" | "ADMIN">): RequestHandler =>
  (request, _response, next) => {
    if (!request.authUser || !roles.includes(request.authUser.role)) {
      throw forbidden("FORBIDDEN", "Insufficient permissions");
    }
    next();
  };
