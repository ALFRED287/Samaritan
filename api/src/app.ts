import express from "express";
import pinoHttp from "pino-http";
import { logger } from "./logger";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export function createApp() {
  const app = express();

  app.use(pinoHttp({ logger }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });

  // Feature routers get mounted here in later phases

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
