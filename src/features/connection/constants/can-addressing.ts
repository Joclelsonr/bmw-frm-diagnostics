import type {
  CanProtocol,
  CanIdentifierFormat,
  CanProtocolDefinition,
} from "../types/can-addressing.types";

export const CAN_IDENTIFIER_LIMITS = {
  standard: {
    bits: 11,
    hexLength: 3,
    min: 0x000,
    max: 0x7ff,
  },

  extended: {
    bits: 29,
    hexLength: 8,
    min: 0x00000000,
    max: 0x1fffffff,
  },
} as const satisfies Record<
  CanIdentifierFormat,
  {
    bits: number;
    hexLength: number;
    min: number;
    max: number;
  }
>;

export const CAN_PROTOCOLS = {
  "6": {
    protocol: "6",
    format: "standard",
    bitRate: 500000,
    description: "ISO 15765-4 (CAN 11/500)",
  },

  "7": {
    protocol: "7",
    format: "extended",
    bitRate: 500000,
    description: "ISO 15765-4 (CAN 29/500)",
  },

  "8": {
    protocol: "8",
    format: "standard",
    bitRate: 250000,
    description: "ISO 15765-4 (CAN 11/250)",
  },

  "9": {
    protocol: "9",
    format: "extended",
    bitRate: 250000,
    description: "ISO 15765-4 (CAN 29/250)",
  },
} as const satisfies Record<CanProtocol, CanProtocolDefinition>;

export const CAN_PROTOCOL_LIST = Object.values(CAN_PROTOCOLS);
