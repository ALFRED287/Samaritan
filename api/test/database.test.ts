import { describe, expect, it } from "vitest";
import { assertTestDatabaseName } from "./database.js";

describe("assertTestDatabaseName", () => {
  it("accepts test database names ending in _test", () => {
    expect(() =>
      assertTestDatabaseName("postgresql://user:pass@localhost:5433/samaritan_test"),
    ).not.toThrow();
  });

  it("rejects database names that do not end in _test", () => {
    expect(() =>
      assertTestDatabaseName("postgresql://user:pass@localhost:5433/samaritan"),
    ).toThrow("TEST_DATABASE_URL database name must end with _test");
  });
});
