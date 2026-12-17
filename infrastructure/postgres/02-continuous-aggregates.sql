CREATE MATERIALIZED VIEW IF NOT EXISTS wifi_measurements_1m
WITH (timescaledb.continuous) AS
SELECT
  time_bucket('1 minute', time) AS bucket,
  session_id,
  bssid,
  AVG(rssi_dbm)::DOUBLE PRECISION AS avg_rssi_dbm,
  MIN(rssi_dbm) AS min_rssi_dbm,
  MAX(rssi_dbm) AS max_rssi_dbm,
  COUNT(*) AS sample_count
FROM wifi_measurements_raw
GROUP BY bucket, session_id, bssid
WITH NO DATA;

SELECT add_continuous_aggregate_policy('wifi_measurements_1m',
  start_offset => INTERVAL '1 day',
  end_offset => INTERVAL '1 minute',
  schedule_interval => INTERVAL '1 minute',
  if_not_exists => TRUE);
