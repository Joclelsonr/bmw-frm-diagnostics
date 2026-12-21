import type { CanProtocol } from "../types/can-addressing.types";
import type { MockCanConfigurationState } from "../types/mock-can-configuration.types";

export const MOCK_CAN_VEHICLE_PROTOCOL: CanProtocol = "6";

export function createDefaultMockCanConfiguration(): MockCanConfigurationState {
  return {
    selectedProtocol: "0",
    activeProtocol: null,
    transmitHeader: null,
    receiveAddress: null,
    autoFormatting: true,
    flowControl: {
      automatic: true,
      mode: 0,
      header: null,
      data: null,
    },
  };
}
