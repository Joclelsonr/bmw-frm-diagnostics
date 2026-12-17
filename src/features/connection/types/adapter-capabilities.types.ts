export type AdapterCapabilityId =
  | "identity"
  | "description"
  | "deviceIdentifier"
  | "voltage"
  | "protocol"
  | "protocolNumber";

export type AdapterCapabilityStatus =
  | "unknown"
  | "supported"
  | "unsupported"
  | "error";

export interface AdapterCapabilityDefinition {
  id: AdapterCapabilityId;
  command: string;
  name: string;
  description: string;
}

export interface AdapterCapabilityResult {
  id: AdapterCapabilityId;
  command: string;
  status: AdapterCapabilityStatus;
  response: string | null;
  durationMs: number;
  checkedAt: number;
  error: string | null;
}

export interface AdapterCapabilitiesReport {
  results: AdapterCapabilityResult[];
  startedAt: number;
  finishedAt: number;
  completed: boolean;
}
