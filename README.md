# WiFiTwin

Local-first indoor Wi-Fi digital twin powered by real Windows Native Wi-Fi (`wlanapi.dll`) measurements.

## Strict Technology Stack
- **Frontend**: React, TypeScript, Three.js
- **Backend**: Node.js, Fastify
- **Measurement**: Python, `ctypes`, Pandas
- **Machine Learning**: `scikit-learn`
- **Database**: PostgreSQL, TimescaleDB, Prisma
- **Messaging**: MQTT (Eclipse Mosquitto)
- **Local AI (Optional)**: Ollama (`ENABLE_OLLAMA=false` by default)
- **Infrastructure**: Docker, Git, OpenTelemetry (`ENABLE_OTEL=false` by default)

## Current Status: Milestone 1
Milestone 1 sets up the repository structure, documentation, authenticated Mosquitto MQTT broker, TimescaleDB database, Prisma schema/migrations, Fastify health endpoint, and minimal idempotent MQTT ingestion service.

See [docs/architecture.md](docs/architecture.md) for the full design.
