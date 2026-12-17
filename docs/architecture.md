# WiFiTwin Architecture Specification

## Overview
WiFiTwin is a local-first indoor Wi-Fi digital twin that captures real Windows Native Wi-Fi measurements (`wlanapi.dll`), persists immutable raw observations alongside Pandas-smoothed summaries in PostgreSQL + TimescaleDB, visualizes 2D floor plans and 2.5D coverage overlays in Three.js, and compares spatial RF models using `scikit-learn`.

## Spatial Progression
1. **2D Floor Plan**: Walls, AP positions, and manually recorded walk-test waypoints `(x, y)` in meters, with optional `z`.
2. **2.5D Visualization**: Three.js extruded walls, elevated AP markers, and 2D floor-plane interpolated heatmaps.
3. **Deferred 3D Volumetric Voxels**: Multi-height 3D voxel prediction and volumetric shaders are deferred until multi-height calibration measurements exist.

## Machine Learning & Guardrails
- **Baselines**: Deterministic IDW interpolation and Log-Distance path-loss regression.
- **Model Comparison**: `LinearRegression`, `RandomForestRegressor`, and `HistGradientBoostingRegressor`.
- **Spatial Block Validation**: Uses **spatial block-based `GroupKFold`** (`SpatialBlockGroupKFold`, partitioning the floor plan into spatial blocks) rather than random splits or naive point-level splits, preventing spatial autocorrelation leakage across nearby waypoints.
- **Metrics**: Reports `MAE` and `RMSE` (in dBm) per model and per spatial block fold.
- **Relocation Guardrail**: Single-AP-placement datasets cannot reliably predict router relocation counterfactuals; multi-placement training epochs (`placement_epoch`) are required before predicting unseen AP positions.
- **Interference & Anomaly Guardrail**: Neighbor BSSID overlap is reported strictly as **channel-overlap estimates**, never as airtime utilization. Statistical outlier scores (if later enabled) are never labeled as proven RF interference.
- **Session Metadata**: `measurement_sessions` supports optional `adapter_model` and `laptop_orientation_deg` to account for NIC and antenna-pattern variance.

## Optional Extensions
- **Ollama** (`ENABLE_OLLAMA=false` default, Docker profile `ai`)
- **OpenTelemetry** (`ENABLE_OTEL=false` default, Docker profile `observability`)
