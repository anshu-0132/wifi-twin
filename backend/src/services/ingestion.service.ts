import type { PrismaClient } from "@prisma/client";

export interface BssRawObservationPayload {
  eventId: string;
  bssid: string;
  ssid: string;
  rssiDbm: number;
  linkQuality?: number | null;
  frequencyKhz: number;
  channel: number;
  band: string;
  phyType: string;
  isConnected?: boolean;
}

export interface BssRawBatchPayload {
  schemaVersion: string;
  scanId: string;
  sessionId: string;
  waypointId?: string | null;
  collectorHost: string;
  observedAtUtc: string;
  position?: { x: number; y: number; z?: number | null } | null;
  observations: BssRawObservationPayload[];
}

export interface LinkTelemetryPayload {
  schemaVersion: string;
  eventId: string;
  sessionId: string;
  collectorHost: string;
  observedAtUtc: string;
  adapterGuid: string;
  connectedBssid?: string | null;
  rxRateKbps?: number | null;
  txRateKbps?: number | null;
  signalQuality?: number | null;
  authAlgo?: string | null;
}

export interface ProbeTelemetryPayload {
  schemaVersion: string;
  eventId: string;
  sessionId: string;
  waypointId?: string | null;
  observedAtUtc: string;
  targetHost: string;
  rttMs?: number | null;
  jitterMs?: number | null;
  packetLossPct?: number | null;
  measuredThroughputMbps?: number | null;
}

export class IngestionService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Idempotently inserts raw BSS scan observations into the TimescaleDB hypertable.
   * Composite PK (event_id, time) and UNIQUE (scan_id, bssid, time) ensure QoS 1 duplicates are ignored.
   */
  async ingestBssRawBatch(payload: BssRawBatchPayload): Promise<{ inserted: number }> {
    if (!payload.observations.length) {
      return { inserted: 0 };
    }

    const time = new Date(payload.observedAtUtc);
    const result = await this.prisma.wifiMeasurementRaw.createMany({
      data: payload.observations.map((obs) => ({
        eventId: obs.eventId,
        scanId: payload.scanId,
        time,
        sessionId: payload.sessionId,
        waypointId: payload.waypointId ?? null,
        collectorHost: payload.collectorHost,
        bssid: obs.bssid,
        ssid: obs.ssid,
        rssiDbm: obs.rssiDbm,
        linkQuality: obs.linkQuality ?? null,
        frequencyKhz: obs.frequencyKhz,
        channel: obs.channel,
        band: obs.band,
        phyType: obs.phyType,
        isConnected: obs.isConnected ?? false,
        x: payload.position?.x ?? null,
        y: payload.position?.y ?? null,
        z: payload.position?.z ?? null
      })),
      skipDuplicates: true
    });

    return { inserted: result.count };
  }

  /**
   * Inserts best-effort (QoS 0) connected-interface telemetry.
   */
  async ingestLinkTelemetry(payload: LinkTelemetryPayload): Promise<{ inserted: number }> {
    const result = await this.prisma.interfaceTelemetry.createMany({
      data: [
        {
          eventId: payload.eventId,
          time: new Date(payload.observedAtUtc),
          sessionId: payload.sessionId,
          collectorHost: payload.collectorHost,
          adapterGuid: payload.adapterGuid,
          connectedBssid: payload.connectedBssid ?? null,
          rxRateKbps: payload.rxRateKbps ?? null,
          txRateKbps: payload.txRateKbps ?? null,
          signalQuality: payload.signalQuality ?? null,
          authAlgo: payload.authAlgo ?? null
        }
      ],
      skipDuplicates: true
    });

    return { inserted: result.count };
  }

  /**
   * Idempotently inserts separated active latency/throughput probe metrics.
   */
  async ingestProbeTelemetry(payload: ProbeTelemetryPayload): Promise<{ inserted: number }> {
    const result = await this.prisma.networkProbeTelemetry.createMany({
      data: [
        {
          eventId: payload.eventId,
          time: new Date(payload.observedAtUtc),
          sessionId: payload.sessionId,
          waypointId: payload.waypointId ?? null,
          targetHost: payload.targetHost,
          rttMs: payload.rttMs ?? null,
          jitterMs: payload.jitterMs ?? null,
          packetLossPct: payload.packetLossPct ?? null,
          measuredThroughputMbps: payload.measuredThroughputMbps ?? null
        }
      ],
      skipDuplicates: true
    });

    return { inserted: result.count };
  }
}
