import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const apiDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function assertTestDatabaseName(databaseUrl: string): void {
  const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  if (!databaseName.endsWith("_test")) {
    throw new Error("TEST_DATABASE_URL database name must end with _test");
  }
}

function getTestEnvironment(): NodeJS.ProcessEnv {
  dotenv.config({
    path: path.resolve(apiDirectory, "..", ".env"),
    quiet: true,
  });

  const developmentDatabaseUrl = process.env.DATABASE_URL;
  if (!developmentDatabaseUrl) {
    throw new Error("DATABASE_URL must be configured in the project .env file");
  }

  let testDatabaseUrl = process.env.TEST_DATABASE_URL;
  if (!testDatabaseUrl) {
    const derivedUrl = new URL(developmentDatabaseUrl);
    derivedUrl.pathname = "/samaritan_test";
    testDatabaseUrl = derivedUrl.toString();
  }

  assertTestDatabaseName(testDatabaseUrl);

  if (new URL(testDatabaseUrl).pathname === new URL(developmentDatabaseUrl).pathname) {
    throw new Error("TEST_DATABASE_URL must point to a database separate from DATABASE_URL");
  }

  return {
    ...process.env,
    NODE_ENV: "test",
    PORT: process.env.PORT ?? "3000",
    TEST_DATABASE_URL: testDatabaseUrl,
    DATABASE_URL: testDatabaseUrl,
  };
}

export function configureTestDatabase(): void {
  const environment = getTestEnvironment();
  process.env.NODE_ENV = environment.NODE_ENV;
  process.env.PORT = environment.PORT;
  process.env.TEST_DATABASE_URL = environment.TEST_DATABASE_URL;
  process.env.DATABASE_URL = environment.DATABASE_URL;
}

export function migrateTestDatabase(): void {
  const environment = getTestEnvironment();
  const prismaCli = path.resolve(apiDirectory, "node_modules", "prisma", "build", "index.js");
  execFileSync(
    process.execPath,
    [
      prismaCli,
      "migrate",
      "deploy",
      "--schema",
      path.resolve(apiDirectory, "prisma", "schema.prisma"),
    ],
    { cwd: apiDirectory, stdio: "inherit", env: environment },
  );
}
