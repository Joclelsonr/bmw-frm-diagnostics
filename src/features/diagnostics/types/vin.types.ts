export interface VinReading {
  ecuId: string;
  vin: string;
  recordNumber: number;
  wmi: string;
  vds: string;
  vis: string;
  rawData: number[];
}

export interface VinParseError {
  ecuId: string;
  message: string;
  payload: number[];
}

export interface VinParseResult {
  readings: VinReading[];
  errors: VinParseError[];
}
