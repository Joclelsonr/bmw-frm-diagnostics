export interface SupportedPidRange {
  basePid: number;
  command: string;
  startPid: number;
  endPid: number;
}

export interface SupportedPidReading {
  ecuId: string;
  basePid: number;
  startPid: number;
  endPid: number;
  supportedPids: number[];
  unsupportedPids: number[];
  hasNextRange: boolean;
  rawData: number[];
}

export interface SupportedPidsParseError {
  ecuId: string;
  message: string;
  payload: number[];
}

export interface SupportedPidsParseResult {
  readings: SupportedPidReading[];
  errors: SupportedPidsParseError[];
}
