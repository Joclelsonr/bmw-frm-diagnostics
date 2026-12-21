import type { CanIdentifier, CanProtocol } from "./can-addressing.types";

export type Elm327CanCommandType =
  | "protocol"
  | "transmit-header"
  | "receive-address"
  | "reset-receive-address";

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
