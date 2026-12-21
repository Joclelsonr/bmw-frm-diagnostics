import {
  CAN_PROTOCOLS,
  CAN_IDENTIFIER_LIMITS,
} from "../constants/can-addressing";

import type {
  CanProtocol,
  CanAddressing,
  CanIdentifier,
  CanIdentifierFormat,
  CanProtocolDefinition,
} from "../types/can-addressing.types";

export function isCanProtocol(protocol: unknown): protocol is CanProtocol {
  return (
    typeof protocol === "string" &&
    Object.prototype.hasOwnProperty.call(CAN_PROTOCOLS, protocol)
  );
}

export function getCanProtocolDefinition(
  protocol: CanProtocol,
): CanProtocolDefinition {
  if (!isCanProtocol(protocol)) {
    throw new Error(`Protocolo CAN inválido: ${protocol}`);
  }

  return { ...CAN_PROTOCOLS[protocol] };
}

export function normalizeCanIdentifier(
  identifier: string,
  format: CanIdentifierFormat,
): string {
  if (format !== "standard" && format !== "extended") {
    throw new Error("Formato de identificador CAN inválido.");
  }

  if (typeof identifier !== "string") {
    throw new Error("O identificador CAN deve ser uma string.");
  }

  const normalized = identifier.trim().toUpperCase();

  if (!normalized || /[^0-9A-F]/.test(normalized)) {
    throw new Error(`Identificador CAN inválido: ${identifier}`);
  }

  const limits = CAN_IDENTIFIER_LIMITS[format];

  if (normalized.length > limits.hexLength) {
    throw new Error(
      `Identificador CAN excede o tamanho permitido: ${identifier}`,
    );
  }

  const value = Number.parseInt(normalized, 16);

  if (value < limits.min || value > limits.max) {
    throw new Error(
      `Identificador CAN fora do intervalo permitido: ${identifier}`,
    );
  }

  return normalized.padStart(limits.hexLength, "0");
}

export function isValidCanIdentifier(
  identifier: string,
  format: CanIdentifierFormat,
): boolean {
  try {
    normalizeCanIdentifier(identifier, format);

    return true;
  } catch {
    return false;
  }
}

export function createCanIdentifier(
  identifier: string,
  format: CanIdentifierFormat,
): CanIdentifier {
  const hex = normalizeCanIdentifier(identifier, format);

  return {
    hex,
    value: Number.parseInt(hex, 16),
    format,
  };
}

export function createCanAddressing(
  protocol: CanProtocol,
  transmitHeader: string,
  receiveAddress: string | null = null,
): CanAddressing {
  const definition = getCanProtocolDefinition(protocol);

  return {
    protocol,

    transmitHeader: createCanIdentifier(transmitHeader, definition.format),

    receiveAddress:
      receiveAddress === null
        ? null
        : createCanIdentifier(receiveAddress, definition.format),
  };
}
