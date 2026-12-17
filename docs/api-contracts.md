# Fastify API Contracts (`/api/v1` & `/ws/v1/live`)

## Milestone 1 Implemented Endpoints
- `GET /api/v1/health`: Verifies PostgreSQL (`SELECT 1`), TimescaleDB extension (`pg_extension`), Mosquitto MQTT client state, and reports optional `ollama` / `otel` status (`disabled` when feature flags are `false`).

## Planned Endpoints (Milestones 3–5)
- **Floorplans & APs**: `/api/v1/floorplans`, `/api/v1/floorplans/:id/walls`, `/api/v1/floorplans/:id/aps` (optional `z`).
- **Sessions & Waypoints**: `/api/v1/sessions` (supports optional `adapterModel` and `laptopOrientationDeg`), `/api/v1/sessions/:id/waypoints` (optional `z`).
- **Separated Measurements**:
  - `GET /api/v1/measurements/rssi` (`view=raw|smoothed`)
  - `GET /api/v1/measurements/link` (`rxRateKbps`, `txRateKbps`, `signalQuality`)
  - `GET /api/v1/measurements/latency` (`rttMs`, `jitterMs`, `packetLossPct`)
  - `GET /api/v1/measurements/channel-overlap` (channel-overlap estimates only; never airtime utilization)
- **ML**: `POST /api/v1/ml/train`, `GET /api/v1/ml/models`, `POST /api/v1/ml/predict`, `GET /api/v1/ml/predictions/:runId`.
- **Optional AI**: `POST /api/v1/ai/diagnose` (returns `503` when `ENABLE_OLLAMA=false`).
