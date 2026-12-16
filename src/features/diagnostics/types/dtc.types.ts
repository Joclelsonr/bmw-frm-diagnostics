export type DtcCategory = "powertrain" | "body" | "chassis" | "network";

export type DtcStatus = "stored" | "pending" | "permanent";

export type DtcCommand = "03" | "07" | "0A";

export interface DtcDefinition {
  description: string;
}

export interface DtcReading {
  ecuId: string;
  code: string;
  category: DtcCategory;
  status: DtcStatus;
  description: string | null;
  rawData: number[];
}

export interface DtcModuleReading {
  ecuId: string;
  status: DtcStatus;
  count: number;
  codes: DtcReading[];
}

export interface DtcParseError {
  ecuId: string;
  message: string;
  payload: number[];
}

export interface DtcParseResult {
  modules: DtcModuleReading[];
  errors: DtcParseError[];
}
