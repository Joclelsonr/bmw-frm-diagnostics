export type CanIdentifierFormat = "standard" | "extended";

export type CanBitRate = 250000 | 500000;

export type CanProtocol = "6" | "7" | "8" | "9";

export interface CanProtocolDefinition {
  protocol: CanProtocol;
  format: CanIdentifierFormat;
  bitRate: CanBitRate;
  description: string;
}

export interface CanIdentifier {
  value: number;
  hex: string;
  format: CanIdentifierFormat;
}

export interface CanAddressing {
  protocol: CanProtocol;
  transmitHeader: CanIdentifier;
  receiveAddress: CanIdentifier | null;
}
