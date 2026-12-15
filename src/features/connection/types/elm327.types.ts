export type VehicleConnectionStatus =
  | "unknown"
  | "checking"
  | "connected"
  | "unavailable";

export interface Elm327Info {
  version: string;
  voltage: number | null;
}

export interface VehicleConnectionInfo {
  status: VehicleConnectionStatus;
  protocol: string | null;
  supportedPids: string | null;
  error: string | null;
}
