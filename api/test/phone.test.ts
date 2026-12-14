import { describe, expect, it } from "vitest";
import { normalizePhone } from "../src/modules/auth/phone.js";

describe("normalizePhone", () => {
  it("normalizes Tanzanian phone formats", () => {
    expect(normalizePhone("0712345678")).toBe("+255712345678");
    expect(normalizePhone("712345678")).toBe("+255712345678");
    expect(normalizePhone("255712345678")).toBe("+255712345678");
    expect(normalizePhone("+255712345678")).toBe("+255712345678");
  });

  it("rejects invalid numbers", () => {
    expect(() => normalizePhone("123")).toThrow("INVALID_PHONE");
  });
});
