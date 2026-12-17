import Fastify, { type FastifyInstance } from "fastify";
import websocket from "@fastify/websocket";
import { loadConfig, type AppConfig } from "./config.js";
import { registerPrisma } from "./plugins/prisma.js";
import { registerMqtt } from "./plugins/mqtt.js";
import { registerHealthRoutes } from "./routes/health.js";

export async function buildApp(overrideConfig?: Partial<AppConfig>): Promise<FastifyInstance> {
  const config: AppConfig = { ...loadConfig(), ...overrideConfig };
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });

  await app.register(websocket);
  await registerPrisma(app);
  await registerMqtt(app, config);
  await registerHealthRoutes(app, config);

  return app;
}
