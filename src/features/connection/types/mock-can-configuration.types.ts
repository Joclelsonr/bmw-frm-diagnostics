import type { CanProtocol, CanIdentifier } from "./can-addressing.types";
import type { Elm327CanFlowControlMode } from "./elm327-configuration.types";

export interface MockCanFlowControlState {
  automatic: boolean;
  mode: Elm327CanFlowControlMode;
  header: CanIdentifier | null;
  data: string | null;
}

export interface MockCanConfigurationState {
  selectedProtocol: "0" | CanProtocol;

  activeProtocol: CanProtocol | null;

  transmitHeader: CanIdentifier | null;

  receiveAddress: CanIdentifier | null;

  autoFormatting: boolean;

  flowControl: MockCanFlowControlState;
}
