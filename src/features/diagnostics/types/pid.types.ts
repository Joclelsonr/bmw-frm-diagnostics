export type ObdPidKey =
  | "engineRpm"
  | "vehicleSpeed"
  | "coolantTemperature"
  | "intakeAirTemperature"
  | "throttlePosition"
  | "controlModuleVoltage";

export type ObdPidUnit = "rpm" | "km/h" | "°C" | "%" | "V";

export interface ObdPidDefinition {
  pid: number;
  command: string;
  key: ObdPidKey;
  name: string;
  unit: ObdPidUnit;
  dataLength: number;
  decode: (data: number[]) => number;
}

export interface ObdPidReading {
  ecuId: string;
  pid: string;
  key: ObdPidKey;
  name: string;
  value: number;
  unit: ObdPidUnit;
  rawData: number[];
}

export interface ObdPidParseError {
  ecuId: string;
  message: string;
  payload: number[];
}

export interface ObdPidParseResult {
  readings: ObdPidReading[];
  errors: ObdPidParseError[];
}
