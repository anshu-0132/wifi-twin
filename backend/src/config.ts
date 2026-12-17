import "dotenv/config";

export interface AppConfig {
  port: number;
  host: string;
  databaseUrl: string;
  mqttUrl: string;
  mqttUsername: string;
  mqttPassword: string;
  enableOllama: boolean;
  ollamaUrl: string;
  enableOtel: boolean;
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 3001),
    host: process.env.HOST ?? "0.0.0.0",
    databaseUrl: process.env.DATABASE_URL ?? "",
    mqttUrl: process.env.MQTT_URL ?? "mqtt://localhost:1883",
    mqttUsername: process.env.MQTT_USERNAME ?? "wifitwin-backend",
    mqttPassword: process.env.MQTT_PASSWORD ?? "backend_dev_pw",
    enableOllama: process.env.ENABLE_OLLAMA === "true",
    ollamaUrl: process.env.OLLAMA_URL ?? "http://localhost:11434",
    enableOtel: process.env.ENABLE_OTEL === "true"
  };
}
