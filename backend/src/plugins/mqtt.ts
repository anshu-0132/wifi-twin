import mqtt, { type MqttClient } from "mqtt";
import type { FastifyInstance } from "fastify";
import type { AppConfig } from "../config.js";
import {
  IngestionService,
  type BssRawBatchPayload,
  type LinkTelemetryPayload,
  type ProbeTelemetryPayload
} from "../services/ingestion.service.js";

export interface MqttPluginState {
  client: MqttClient;
  isConnected: () => boolean;
}

declare module "fastify" {
  interface FastifyInstance {
    mqttState: MqttPluginState;
  }
}

export async function registerMqtt(app: FastifyInstance, config: AppConfig): Promise<void> {
  const ingestion = new IngestionService(app.prisma);
  let connected = false;

  const client = mqtt.connect(config.mqttUrl, {
    username: config.mqttUsername,
    password: config.mqttPassword,
    clientId: `wifitwin-backend-${process.pid}-${Date.now()}`,
    reconnectPeriod: 2000,
    connectTimeout: 5000
  });

  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => resolve(), 3000);

    client.once("connect", () => {
      connected = true;
      clearTimeout(timer);
      client.subscribe(
        [
          "wifitwin/collector/+/telemetry/bss_raw",
          "wifitwin/collector/+/telemetry/link",
          "wifitwin/collector/+/telemetry/probe"
        ],
        { qos: 1 },
        (err) => {
          if (err) {
            app.log.error({ err }, "MQTT subscription error");
          }
          resolve();
        }
      );
    });

    client.once("error", (err) => {
      app.log.warn({ err }, "Initial MQTT connection warning");
      clearTimeout(timer);
      resolve();
    });
  });

  client.on("connect", () => {
    connected = true;
  });
  client.on("offline", () => {
    connected = false;
  });
  client.on("close", () => {
    connected = false;
  });

  client.on("message", async (topic, rawPayload) => {
    try {
      const parsed = JSON.parse(rawPayload.toString("utf8"));
      if (topic.endsWith("/telemetry/bss_raw")) {
        await ingestion.ingestBssRawBatch(parsed as BssRawBatchPayload);
      } else if (topic.endsWith("/telemetry/link")) {
        await ingestion.ingestLinkTelemetry(parsed as LinkTelemetryPayload);
      } else if (topic.endsWith("/telemetry/probe")) {
        await ingestion.ingestProbeTelemetry(parsed as ProbeTelemetryPayload);
      }
    } catch (err) {
      app.log.error({ err, topic }, "Failed to process MQTT telemetry message");
    }
  });

  app.decorate("mqttState", {
    client,
    isConnected: () => connected && client.connected
  });

  app.addHook("onClose", async () => {
    await new Promise<void>((resolve) => {
      client.end(true, {}, () => resolve());
    });
  });
}
