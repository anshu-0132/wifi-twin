# Windows Native Wi-Fi Collector Design (`wlanapi.dll`)

## Asynchronous Scan Model
- `WlanScan` is strictly asynchronous. The collector registers an ACM callback via `WlanRegisterNotification` (`WLAN_NOTIFICATION_SOURCE_ACM`) listening for:
  - `wlan_notification_acm_scan_complete`
  - `wlan_notification_acm_scan_fail`
- **No 1-second BSS polling loop**:
  - Default trigger mode is **waypoint-triggered scans**, waiting asynchronously for `scan_complete` before reading `WlanGetNetworkBssList`.
  - Background/periodic BSS scan cooldown is configurable (minimum cooldown $\ge 5\,\text{s}$ by default) to respect Windows WLAN driver throttling.
- **Separated Pipelines**:
  1. **BSS Scan Pipeline**: `WlanScan` (async) -> `scan_complete` notification -> `WlanGetNetworkBssList` -> immutable raw observations (`wifi_measurements_raw`) + separate Pandas smoothed summaries (`wifi_measurements_smoothed`).
  2. **Connected-Interface Link Pipeline**: Independent `WlanQueryInterface` (`wlan_intf_opcode_current_connection`) capturing `rx_rate_kbps`, `tx_rate_kbps`, `signal_quality`, and `connected_bssid` -> `interface_telemetry`.
  3. **Active Probe Pipeline (Optional)**: Separated RTT/jitter/throughput probes -> `network_probe_telemetry`.

## Error & Location Permission Diagnostics
- Location-permission errors are **explicitly distinguished** from general Windows WLAN API errors:
  - **`WlanOpenHandle` `ERROR_ACCESS_DENIED` (`5`)** is **NOT** automatically classified as a location-permission error (it may reflect service permissions, handle policy, or restricted context).
  - Location-permission classification inspects the failing API stage (`WlanScan` / `WlanGetNetworkBssList`), Windows Location Services consent/capability status, and Win32 error context (`ERROR_ACCESS_DENIED` on BSSID enumeration vs. `ERROR_INVALID_STATE`, `ERROR_NOT_SUPPORTED`, etc.).
- Collector status reports structured `locationPermission` (`GRANTED | DENIED | UNKNOWN`) separately from `wlanApiError` (`{ function, win32Code, message }`).
