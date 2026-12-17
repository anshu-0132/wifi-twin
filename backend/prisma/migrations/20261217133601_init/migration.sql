-- CreateEnum
CREATE TYPE "WallMaterial" AS ENUM ('DRYWALL', 'BRICK', 'CONCRETE', 'GLASS', 'WOOD', 'METAL');

-- CreateEnum
CREATE TYPE "FrequencyBand" AS ENUM ('GHZ_2_4', 'GHZ_5', 'GHZ_6');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "MlModelType" AS ENUM ('IDW', 'LOG_DISTANCE', 'LINEAR_REGRESSION', 'RANDOM_FOREST', 'HIST_GRADIENT_BOOSTING');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED');

-- CreateTable
CREATE TABLE "floorplans" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "width_m" DOUBLE PRECISION NOT NULL,
    "depth_m" DOUBLE PRECISION NOT NULL,
    "default_height_m" DOUBLE PRECISION,
    "scale_px_per_m" DOUBLE PRECISION,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "floorplans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wall_segments" (
    "id" UUID NOT NULL,
    "floorplan_id" UUID NOT NULL,
    "x1" DOUBLE PRECISION NOT NULL,
    "y1" DOUBLE PRECISION NOT NULL,
    "x2" DOUBLE PRECISION NOT NULL,
    "y2" DOUBLE PRECISION NOT NULL,
    "height_m" DOUBLE PRECISION,
    "material" "WallMaterial" NOT NULL DEFAULT 'DRYWALL',
    "attenuation_24g_db" DOUBLE PRECISION NOT NULL DEFAULT 3.0,
    "attenuation_5g_db" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
    "attenuation_6g_db" DOUBLE PRECISION NOT NULL DEFAULT 7.0,

    CONSTRAINT "wall_segments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access_points" (
    "id" UUID NOT NULL,
    "floorplan_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "bssid" TEXT NOT NULL,
    "ssid" TEXT,
    "band" "FrequencyBand" NOT NULL,
    "channel" INTEGER,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "z" DOUBLE PRECISION,
    "is_managed" BOOLEAN NOT NULL DEFAULT true,
    "placement_epoch" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "access_points_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "measurement_sessions" (
    "id" UUID NOT NULL,
    "floorplan_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "collector_host" TEXT NOT NULL,
    "adapter_guid" TEXT NOT NULL,
    "adapter_model" TEXT,
    "laptop_orientation_deg" DOUBLE PRECISION,
    "status" "SessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ(6),

    CONSTRAINT "measurement_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calibration_waypoints" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "seq" INTEGER NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "z" DOUBLE PRECISION,
    "note" TEXT,
    "recorded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "calibration_waypoints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wifi_measurements_smoothed" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "waypoint_id" UUID NOT NULL,
    "bssid" TEXT NOT NULL,
    "window_start" TIMESTAMPTZ(6) NOT NULL,
    "window_end" TIMESTAMPTZ(6) NOT NULL,
    "sample_count" INTEGER NOT NULL,
    "median_rssi_dbm" DOUBLE PRECISION NOT NULL,
    "mean_rssi_dbm" DOUBLE PRECISION NOT NULL,
    "std_rssi_db" DOUBLE PRECISION,
    "iqr_rssi_db" DOUBLE PRECISION,

    CONSTRAINT "wifi_measurements_smoothed_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ml_models" (
    "id" UUID NOT NULL,
    "floorplan_id" UUID NOT NULL,
    "model_type" "MlModelType" NOT NULL,
    "target_bssid" TEXT,
    "placement_epoch" INTEGER NOT NULL DEFAULT 1,
    "cv_strategy" TEXT NOT NULL DEFAULT 'SpatialBlockGroupKFold-5',
    "mae_db" DOUBLE PRECISION NOT NULL,
    "rmse_db" DOUBLE PRECISION NOT NULL,
    "fold_metrics_json" JSONB NOT NULL,
    "artifact_path" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "trained_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ml_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prediction_runs" (
    "id" UUID NOT NULL,
    "model_id" UUID NOT NULL,
    "floorplan_id" UUID NOT NULL,
    "grid_resolution_m" DOUBLE PRECISION NOT NULL,
    "fixed_z_m" DOUBLE PRECISION,
    "cell_count" INTEGER NOT NULL DEFAULT 0,
    "status" "JobStatus" NOT NULL DEFAULT 'PENDING',
    "error_message" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prediction_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grid_predictions" (
    "id" BIGSERIAL NOT NULL,
    "run_id" UUID NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "z" DOUBLE PRECISION,
    "predicted_rssi_dbm" DOUBLE PRECISION NOT NULL,
    "best_bssid" TEXT,
    "is_weak_coverage" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "grid_predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_diagnostics" (
    "id" UUID NOT NULL,
    "floorplan_id" UUID NOT NULL,
    "session_id" UUID,
    "prediction_run_id" UUID,
    "ollama_model" TEXT NOT NULL,
    "response_markdown" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_diagnostics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wifi_measurements_raw" (
    "event_id" UUID NOT NULL,
    "scan_id" UUID NOT NULL,
    "time" TIMESTAMPTZ(6) NOT NULL,
    "session_id" UUID NOT NULL,
    "waypoint_id" UUID,
    "collector_host" TEXT NOT NULL,
    "bssid" TEXT NOT NULL,
    "ssid" TEXT NOT NULL,
    "rssi_dbm" SMALLINT NOT NULL,
    "link_quality" SMALLINT,
    "frequency_khz" INTEGER NOT NULL,
    "channel" SMALLINT NOT NULL,
    "band" TEXT NOT NULL,
    "phy_type" TEXT NOT NULL,
    "is_connected" BOOLEAN NOT NULL DEFAULT false,
    "x" DOUBLE PRECISION,
    "y" DOUBLE PRECISION,
    "z" DOUBLE PRECISION,

    CONSTRAINT "wifi_measurements_raw_pkey" PRIMARY KEY ("event_id","time")
);

-- CreateTable
CREATE TABLE "interface_telemetry" (
    "event_id" UUID NOT NULL,
    "time" TIMESTAMPTZ(6) NOT NULL,
    "session_id" UUID NOT NULL,
    "collector_host" TEXT NOT NULL,
    "adapter_guid" TEXT NOT NULL,
    "connected_bssid" TEXT,
    "rx_rate_kbps" INTEGER,
    "tx_rate_kbps" INTEGER,
    "signal_quality" SMALLINT,
    "auth_algo" TEXT,

    CONSTRAINT "interface_telemetry_pkey" PRIMARY KEY ("event_id","time")
);

-- CreateTable
CREATE TABLE "network_probe_telemetry" (
    "event_id" UUID NOT NULL,
    "time" TIMESTAMPTZ(6) NOT NULL,
    "session_id" UUID NOT NULL,
    "waypoint_id" UUID,
    "target_host" TEXT NOT NULL,
    "rtt_ms" DOUBLE PRECISION,
    "jitter_ms" DOUBLE PRECISION,
    "packet_loss_pct" DOUBLE PRECISION,
    "measured_throughput_mbps" DOUBLE PRECISION,

    CONSTRAINT "network_probe_telemetry_pkey" PRIMARY KEY ("event_id","time")
);

-- CreateIndex
CREATE INDEX "wall_segments_floorplan_id_idx" ON "wall_segments"("floorplan_id");

-- CreateIndex
CREATE INDEX "access_points_floorplan_id_bssid_idx" ON "access_points"("floorplan_id", "bssid");

-- CreateIndex
CREATE INDEX "measurement_sessions_floorplan_id_started_at_idx" ON "measurement_sessions"("floorplan_id", "started_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "calibration_waypoints_session_id_seq_key" ON "calibration_waypoints"("session_id", "seq");

-- CreateIndex
CREATE UNIQUE INDEX "wifi_measurements_smoothed_session_id_waypoint_id_bssid_win_key" ON "wifi_measurements_smoothed"("session_id", "waypoint_id", "bssid", "window_start");

-- CreateIndex
CREATE INDEX "ml_models_floorplan_id_is_active_idx" ON "ml_models"("floorplan_id", "is_active");

-- CreateIndex
CREATE INDEX "prediction_runs_floorplan_id_created_at_idx" ON "prediction_runs"("floorplan_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "grid_predictions_run_id_x_y_idx" ON "grid_predictions"("run_id", "x", "y");

-- CreateIndex
CREATE INDEX "ai_diagnostics_floorplan_id_created_at_idx" ON "ai_diagnostics"("floorplan_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "wifi_measurements_raw_session_id_bssid_time_idx" ON "wifi_measurements_raw"("session_id", "bssid", "time" DESC);

-- CreateIndex
CREATE INDEX "wifi_measurements_raw_waypoint_id_time_idx" ON "wifi_measurements_raw"("waypoint_id", "time" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "wifi_measurements_raw_scan_id_bssid_time_key" ON "wifi_measurements_raw"("scan_id", "bssid", "time");

-- CreateIndex
CREATE INDEX "interface_telemetry_session_id_time_idx" ON "interface_telemetry"("session_id", "time" DESC);

-- CreateIndex
CREATE INDEX "network_probe_telemetry_session_id_time_idx" ON "network_probe_telemetry"("session_id", "time" DESC);

-- AddForeignKey
ALTER TABLE "wall_segments" ADD CONSTRAINT "wall_segments_floorplan_id_fkey" FOREIGN KEY ("floorplan_id") REFERENCES "floorplans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_points" ADD CONSTRAINT "access_points_floorplan_id_fkey" FOREIGN KEY ("floorplan_id") REFERENCES "floorplans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "measurement_sessions" ADD CONSTRAINT "measurement_sessions_floorplan_id_fkey" FOREIGN KEY ("floorplan_id") REFERENCES "floorplans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "calibration_waypoints" ADD CONSTRAINT "calibration_waypoints_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "measurement_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wifi_measurements_smoothed" ADD CONSTRAINT "wifi_measurements_smoothed_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "measurement_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wifi_measurements_smoothed" ADD CONSTRAINT "wifi_measurements_smoothed_waypoint_id_fkey" FOREIGN KEY ("waypoint_id") REFERENCES "calibration_waypoints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ml_models" ADD CONSTRAINT "ml_models_floorplan_id_fkey" FOREIGN KEY ("floorplan_id") REFERENCES "floorplans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prediction_runs" ADD CONSTRAINT "prediction_runs_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES "ml_models"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prediction_runs" ADD CONSTRAINT "prediction_runs_floorplan_id_fkey" FOREIGN KEY ("floorplan_id") REFERENCES "floorplans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grid_predictions" ADD CONSTRAINT "grid_predictions_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "prediction_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_diagnostics" ADD CONSTRAINT "ai_diagnostics_floorplan_id_fkey" FOREIGN KEY ("floorplan_id") REFERENCES "floorplans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
