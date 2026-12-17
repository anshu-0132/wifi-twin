import type { FastifyInstance } from "fastify";
import type { AppConfig } from "../config.js";

export async function registerHealthRoutes(app: FastifyInstance, config: AppConfig): Promise<void> {
  app.get("/api/v1/health", async (_request, reply) => {
    let postgresStatus: "up" | "down" = "down";
    let timescaledbStatus: "up" | "down" = "down";
    let timescaledbVersion: string | null = null;

    try {
      await app.prisma.$queryRaw`SELECT 1`;
      postgresStatus = "up";

      const ext = await app.prisma.$queryRaw<Array<{ extversion: string }>>`
        SELECT extversion FROM pg_extension WHERE extname = 'timescaledb'
      `;
      if (ext.length > 0) {
        timescaledbStatus = "up";
        timescaledbVersion = ext[0].extversion;
      }
    } catch (err) {
      app.log.error({ err }, "Database health check failed");
    }

    const mqttStatus = app.mqttState.isConnected() ? "up" : "down";
    const healthy = postgresStatus === "up" && timescaledbStatus === "up" && mqttStatus === "up";

    return reply.code(healthy ? 200 : 503).send({
      status: healthy ? "ok" : "degraded",
      core: {
        postgres: postgresStatus,
        timescaledb: timescaledbStatus,
        timescaledbVersion,
        mqtt: mqttStatus
      },
      optional: {
        ollama: config.enableOllama ? "enabled" : "disabled",
        otel: config.enableOtel ? "enabled" : "disabled"
      }
    });
  });
}
