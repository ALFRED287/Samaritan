import request from "supertest";
import { describe, expect, it } from "vitest";

const { createApp } = await import("../src/app.js");
const app = createApp();

describe("HTTP foundation", () => {
  it("returns healthy API and database status", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", db: "up" });
  });

  it("returns a structured 404", async () => {
    const response = await request(app).get("/missing");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("returns INVALID_JSON for malformed JSON", async () => {
    const response = await request(app)
      .post("/anything")
      .set("Content-Type", "application/json")
      .send("{");
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_JSON");
  });
});
