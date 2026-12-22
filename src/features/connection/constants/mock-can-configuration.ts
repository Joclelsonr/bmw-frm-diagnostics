import type { CanProtocol } from "../types/can-addressing.types";
import type { MockCanConfigurationState } from "../types/mock-can-configuration.types";

export const MOCK_CAN_VEHICLE_PROTOCOL: CanProtocol = "6";
export const MOCK_CAN_FUNCTIONAL_HEADER = "7DF";
export const MOCK_CAN_SEGMENTED_COMMANDS = new Set<string>(["03", "0902"]);
export const MOCK_CAN_RESPONSE_HEADERS = {
  "7E0": "7E8",
  "7E4": "7EC",
} as const;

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
