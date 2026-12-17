# MQTT Event Contracts & Security

## Broker Authentication & ACLs
- Eclipse Mosquitto runs with `allow_anonymous false`, `password_file`, and `acl_file`.
- Accounts:
  - `collector-win`: write `wifitwin/collector/+/status` & `wifitwin/collector/+/telemetry/#`; read `wifitwin/collector/+/cmd`.
  - `wifitwin-ml`: read `wifitwin/ml/jobs/+/request`; write `wifitwin/ml/jobs/+/status`.
  - `wifitwin-backend`: readwrite `wifitwin/#`.

## QoS, Retention & Best-Effort Policies

| Topic | QoS | Retain | Semantics & Loss/Duplicate Handling |
| :--- | :---: | :---: | :--- |
| `wifitwin/collector/{hostId}/status` | `1` | `true` | Only retained topic; paired with LWT (`online: false`). |
| `wifitwin/collector/{hostId}/telemetry/bss_raw` | `1` | `false` | Deterministic `eventId` per `(scanId, bssid)`; backend enforces `ON CONFLICT (event_id, time) DO NOTHING`. |
| `wifitwin/collector/{hostId}/telemetry/bss_smoothed` | `1` | `false` | Upserted by `(session_id, waypoint_id, bssid, window_start)`. |
| `wifitwin/collector/{hostId}/telemetry/link` | `0` | `false` | **Explicitly best-effort (QoS 0)**: packet drops or broker disconnects may lose individual link-rate ticks without retransmission. |
| `wifitwin/collector/{hostId}/telemetry/probe` | `1` | `false` | Deterministic `eventId`; idempotent insert. |
| `wifitwin/collector/{hostId}/cmd` | `1` | `false` | Collector deduplicates by `commandId`; supports `scanCooldownSec` and waypoint-triggered scan commands. |
| `wifitwin/ml/jobs/{train\|predict}/request` | `1` | `false` | ML worker checks `jobId` idempotently. |
| `wifitwin/ml/jobs/{jobId}/status` | `1` | `false` | Monotonic job status updates. |
