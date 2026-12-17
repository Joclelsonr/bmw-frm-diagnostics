export type BmwModuleId =
  | "DME"
  | "EGS"
  | "DSC"
  | "CAS"
  | "JBE"
  | "KOMBI"
  | "FRM"
  | "IHKA"
  | "MRS";

export type BmwModuleCategory =
  | "powertrain"
  | "chassis"
  | "body"
  | "safety"
  | "comfort";

export type BmwModuleStatus =
  | "unknown"
  | "checking"
  | "available"
  | "unavailable"
  | "error";

export interface BmwModuleDefinition {
  id: BmwModuleId;
  name: string;
  description: string;
  category: BmwModuleCategory;
}

export interface BmwModuleIdentification {
  partNumber: string | null;
  hardwareVersion: string | null;
  softwareVersion: string | null;
  vin: string | null;
}

export interface BmwModuleState {
  moduleId: BmwModuleId;
  status: BmwModuleStatus;
  identification: BmwModuleIdentification | null;
  lastCheckedAt: number | null;
  error: string | null;
}
