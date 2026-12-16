import type { ObdPidKey } from "./pid.types";

export interface LiveSensorSample {
  timestamp: number;
  value: number;
}

export interface LiveSensorSeries {
  ecuId: string;
  key: ObdPidKey;
  name: string;
  unit: string;
  samples: LiveSensorSample[];
}

export type LiveSensorHistory = Record<string, LiveSensorSeries>;

export type LiveSensorInterval = 1000 | 2000 | 3000 | 5000 | 10000;

export interface LiveSensorsConfig {
  intervalMs: LiveSensorInterval;
  keys: ObdPidKey[];
}
