import { randomUUID } from "node:crypto";
import mqtt from "mqtt";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app.js";
import { IngestionService } from "../src/services/ingestion.service.js";

describe("Idempotent TimescaleDB & MQTT ingestion", () => {
  let app: FastifyInstance;
  let ingestion: IngestionService;
  const createdSessionIds: string[] = [];

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
    ingestion = new IngestionService(app.prisma);
  });

  afterAll(async () => {
    if (createdSessionIds.length > 0) {
      await app.prisma.wifiMeasurementRaw.deleteMany({
        where: { sessionId: { in: createdSessionIds } }
      });
      await app.prisma.interfaceTelemetry.deleteMany({
        where: { sessionId: { in: createdSessionIds } }
      });
      await app.prisma.networkProbeTelemetry.deleteMany({
        where: { sessionId: { in: createdSessionIds } }
      });
    }
    await app.close();
  });

  it("ignores duplicate BSS raw observations via composite (event_id, time) and (scan_id, bssid, time)", async () => {
    const sessionId = randomUUID();
    const scanId = randomUUID();
    createdSessionIds.push(sessionId);

    const payload = {
      schemaVersion: "1.0",
      scanId,
      sessionId,
      waypointId: null,
      collectorHost: "win-test-laptop",
      observedAtUtc: new Date().toISOString(),
      position: { x: 2.5, y: 4.0, z: null },
      observations: [
        {
          eventId: randomUUID(),
          bssid: "aa:bb:cc:dd:ee:01",
          ssid: "HomeWiFi-5G",
          rssiDbm: -54,
          linkQuality: 86,
          frequencyKhz: 5180000,
          channel: 36,
          band: "5GHz",
          phyType: "802.11ax",
          isConnected: true
        },
        {
          eventId: randomUUID(),
          bssid: "aa:bb:cc:dd:ee:02",
          ssid: "NeighborNet",
          rssiDbm: -78,
          linkQuality: 32,
          frequencyKhz: 2437000,
          channel: 6,
          band: "2.4GHz",
          phyType: "802.11n",
          isConnected: false
        }
      ]
    };

    const first = await ingestion.ingestBssRawBatch(payload);
    const second = await ingestion.ingestBssRawBatch(payload);
    // Simulate identical (scan_id, bssid, time) even if a caller regenerated eventId
    const thirdDifferentEventIdSameScan = await ingestion.ingestBssRawBatch({
      ...payload,
      observations: payload.observations.map((o) => ({ ...o, eventId: randomUUID() }))
    });

    expect(first.inserted).toBe(2);
    expect(second.inserted).toBe(0);
    expect(thirdDifferentEventIdSameScan.inserted).toBe(0);

    const count = await app.prisma.wifiMeasurementRaw.count({
      where: { sessionId }
    });
    expect(count).toBe(2);
  });

  it("handles duplicate QoS 1 MQTT deliveries over authenticated collector-win connection", async () => {
    const sessionId = randomUUID();
    const scanId = randomUUID();
    const probeEventId = randomUUID();
    createdSessionIds.push(sessionId);

    const collectorUsername = process.env.TEST_MQTT_COLLECTOR_USERNAME ?? "collector-win";
    const collectorPassword = process.env.TEST_MQTT_COLLECTOR_PASSWORD;
    if (!collectorPassword) {
      throw new Error("TEST_MQTT_COLLECTOR_PASSWORD must be set in backend/.env");
    }

    const collectorClient = mqtt.connect(process.env.MQTT_URL ?? "mqtt://localhost:1883", {
      username: collectorUsername,
      password: collectorPassword,
      clientId: `test-collector-${Date.now()}`
    });

    await new Promise<void>((resolve, reject) => {
      collectorClient.once("connect", () => resolve());
      collectorClient.once("error", reject);
    });

    const bssPayload = JSON.stringify({
      schemaVersion: "1.0",
      scanId,
      sessionId,
      collectorHost: "win-test-laptop",
      observedAtUtc: new Date().toISOString(),
      position: { x: 1.0, y: 1.5 },
      observations: [
        {
          eventId: randomUUID(),
          bssid: "11:22:33:44:55:66",
          ssid: "LabAP",
          rssiDbm: -61,
          linkQuality: 72,
          frequencyKhz: 5220000,
          channel: 44,
          band: "5GHz",
          phyType: "802.11ac",
          isConnected: true
        }
      ]
    });

    const probePayload = JSON.stringify({
      schemaVersion: "1.0",
      eventId: probeEventId,
      sessionId,
      observedAtUtc: new Date().toISOString(),
      targetHost: "192.168.1.1",
      rttMs: 3.4,
      jitterMs: 0.6,
      packetLossPct: 0
    });

    // Publish identical messages twice to simulate QoS 1 duplicate delivery
    await new Promise<void>((resolve, reject) => {
      collectorClient.publish("wifitwin/collector/win-test-laptop/telemetry/bss_raw", bssPayload, { qos: 1 }, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    await new Promise<void>((resolve, reject) => {
      collectorClient.publish("wifitwin/collector/win-test-laptop/telemetry/bss_raw", bssPayload, { qos: 1 }, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    await new Promise<void>((resolve, reject) => {
      collectorClient.publish("wifitwin/collector/win-test-laptop/telemetry/probe", probePayload, { qos: 1 }, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    await new Promise<void>((resolve, reject) => {
      collectorClient.publish("wifitwin/collector/win-test-laptop/telemetry/probe", probePayload, { qos: 1 }, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // Wait briefly for async MQTT subscriber persistence
    await new Promise((r) => setTimeout(r, 500));

    const bssCount = await app.prisma.wifiMeasurementRaw.count({ where: { sessionId } });
    const probeCount = await app.prisma.networkProbeTelemetry.count({ where: { sessionId } });

    expect(bssCount).toBe(1);
    expect(probeCount).toBe(1);

    await new Promise<void>((resolve) => collectorClient.end(true, {}, () => resolve()));
  });
});
