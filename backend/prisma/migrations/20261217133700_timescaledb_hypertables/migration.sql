CREATE EXTENSION IF NOT EXISTS timescaledb;

SELECT create_hypertable('wifi_measurements_raw', by_range('time', INTERVAL '1 day'), if_not_exists => TRUE);
SELECT create_hypertable('interface_telemetry', by_range('time', INTERVAL '1 day'), if_not_exists => TRUE);
SELECT create_hypertable('network_probe_telemetry', by_range('time', INTERVAL '1 day'), if_not_exists => TRUE);

ALTER TABLE wifi_measurements_raw SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'session_id, bssid'
);
SELECT add_compression_policy('wifi_measurements_raw', INTERVAL '7 days', if_not_exists => TRUE);

ALTER TABLE interface_telemetry SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'session_id'
);
SELECT add_compression_policy('interface_telemetry', INTERVAL '7 days', if_not_exists => TRUE);
