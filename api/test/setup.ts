import { beforeEach } from "vitest";
import { configureTestDatabase } from "./database.js";

configureTestDatabase();
process.env.JWT_ACCESS_SECRET = "test-access-secret-at-least-32-characters";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-at-least-32-characters";
const { prisma } = await import("../src/db.js");

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE TABLE "OtpCode", "RefreshToken", "User" CASCADE`;
});
