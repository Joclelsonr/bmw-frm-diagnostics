import type { IsoTpFlowControlData } from "../types/elm327-flow-control.types";

export function isValidIsoTpBlockSize(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 0xff;
}

export function isValidIsoTpSeparationTime(value: number): boolean {
  if (!Number.isInteger(value)) {
    return false;
  }

  return (value >= 0x00 && value <= 0x7f) || (value >= 0xf1 && value <= 0xf9);
}

export function encodeIsoTpFlowControlData(data: IsoTpFlowControlData): string {
  if (!data || typeof data !== "object") {
    throw new Error("Dados de Flow Control inválidos.");
  }

  if (data.flowStatus !== 0) {
    throw new Error("Flow Status não autorizado.");
  }

  if (!isValidIsoTpBlockSize(data.blockSize)) {
    throw new Error("Block Size inválido.");
  }

  if (!isValidIsoTpSeparationTime(data.separationTime)) {
    throw new Error("Separation Time inválido.");
  }

  const bytes = [0x30 | data.flowStatus, data.blockSize, data.separationTime];

  return bytes
    .map((byte) => byte.toString(16).toUpperCase().padStart(2, "0"))
    .join("");
}
