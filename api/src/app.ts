import express from "express";
import helmet from "helmet";
import cors from "cors";
import { createRequire } from "node:module";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { prisma } from "./db.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { authRouter } from "./modules/auth/authRoutes.js";
import { userRouter } from "./modules/users/userRoutes.js";

export function createApp() {
  const app = express();
  const require = createRequire(import.meta.url);
  const PinoHttp = require("pino-http") as typeof import("pino-http").default;

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || config.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("CORS origin is not allowed"));
      },
    }),
  );
  app.use(
    PinoHttp({
      logger,
      redact: ["req.headers.authorization"],
    }),
  );
  app.use(express.json());

  app.get("/health", async (_request, response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      response.status(200).json({ status: "ok", db: "up" });
    } catch {
      response.status(503).json({ status: "degraded", db: "down" });
    }
  });

  app.use("/auth", authRouter);
  app.use("/users", userRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
