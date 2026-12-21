import type { CanIdentifier, CanProtocol } from "./can-addressing.types";

export type Elm327CanCommandType =
  | "protocol"
  | "transmit-header"
  | "receive-address"
  | "reset-receive-address"
  | "can-auto-formatting"
  | "can-auto-flow-control"
  | "flow-control-header"
  | "flow-control-data"
  | "flow-control-mode";

export interface Elm327CanCommand {
  type: Elm327CanCommandType;
  command: string;
  description: string;
}

export interface Elm327CanAddressingCommandPlan {
  protocol: CanProtocol;
  transmitHeader: CanIdentifier;
  receiveAddress: CanIdentifier | null;
  commands: Elm327CanCommand[];
}
