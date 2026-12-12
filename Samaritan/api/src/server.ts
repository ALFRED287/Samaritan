import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { createApp } from "./app";
import { SelcomClient } from "./selcom";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const selcom = new SelcomClient(
  process.env.SELCOM_BASE_URL ?? "",
  process.env.SELCOM_API_KEY ?? "",
  process.env.SELCOM_API_SECRET ?? "",
  process.env.SELCOM_VENDOR ?? "",
);

const port = Number(process.env.PORT ?? 3001);
const app = createApp(prisma, selcom);
const server = app.listen(port, () => {
  console.log(`Samaritan API listening on port ${port}`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
}

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());
