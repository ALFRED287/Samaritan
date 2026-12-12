import { config } from "./config";
import { logger } from "./logger";
import { createApp } from "./app";

const app = createApp();

const server = app.listen(config.PORT, () => {
  logger.info(`Samaritan API listening on port ${config.PORT} (${config.NODE_ENV})`);
});

function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
