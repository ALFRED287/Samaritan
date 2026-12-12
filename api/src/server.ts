import { createApp } from "./app.js";
import { config } from "./config.js";
import { logger } from "./logger.js";
import { disconnectDatabase } from "./db.js";

const app = createApp();
const server = app.listen(config.PORT, () => {
  logger.info({ port: config.PORT }, "Samaritan API listening");
});

let shuttingDown = false;
const shutdown = async (signal: string) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "Shutting down");
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
