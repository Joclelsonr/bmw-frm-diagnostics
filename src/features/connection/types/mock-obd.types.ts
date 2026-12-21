export type MockObdFaultType =
  | "invalid-response"
  | "transport-error"
  | "disconnect";

export interface MockObdFault {
  command: string;
  type: MockObdFaultType;
}
