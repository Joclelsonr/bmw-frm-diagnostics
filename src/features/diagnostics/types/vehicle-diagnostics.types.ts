import type { VinReading } from "./vin.types";
import type { ObdPidReading } from "./pid.types";
import type { DtcModuleReading } from "./dtc.types";
import type { DiagnosticError } from "./diagnostics.types";
import type { SupportedPidReading } from "./supported-pids.types";

export type DiagnosticOperation =
  | "vin"
  | "sensors"
  | "faults"
  | "supported-pids"
  | "full-scan"
  | "live-sensors";

export interface VehicleDiagnosticsData {
  vin: VinReading[];
  readings: ObdPidReading[];
  dtcs: DtcModuleReading[];
  supportedPids: SupportedPidReading[];
}

export interface VehicleDiagnosticsTimestamps {
  vin: number | null;
  sensors: number | null;
  faults: number | null;
  supportedPids: number | null;
}

export interface VehicleDiagnosticsState {
  data: VehicleDiagnosticsData;
  timestamps: VehicleDiagnosticsTimestamps;
  activeOperation: DiagnosticOperation | null;
  errors: DiagnosticError[];
}
