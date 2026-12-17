import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app.js";

describe("GET /api/v1/health", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("reports Postgres, TimescaleDB, and MQTT as up while optional services are disabled", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/health"
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.status).toBe("ok");
    expect(body.core.postgres).toBe("up");
    expect(body.core.timescaledb).toBe("up");
    expect(typeof body.core.timescaledbVersion).toBe("string");
    expect(body.core.mqtt).toBe("up");
    expect(body.optional).toEqual({
      ollama: "disabled",
      otel: "disabled"
    });
  });
});
