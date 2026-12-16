import { SUPPORTED_PID_RANGE_MAP } from "../constants/supported-pids";

import type {
  SupportedPidReading,
  SupportedPidsParseResult,
} from "../types/supported-pids.types";
import type { IsoTpMessage } from "../types/iso-tp.types";

const MODE_01_RESPONSE = 0x41;

export function decodeSupportedPids(basePid: number, data: number[]): number[] {
  if (!SUPPORTED_PID_RANGE_MAP.has(basePid)) {
    throw new Error("Intervalo de PIDs inválido.");
  }

  if (data.length !== 4) {
    throw new Error("O mapa de PIDs deve possuir quatro bytes.");
  }

  if (data.some((byte) => !Number.isInteger(byte) || byte < 0 || byte > 255)) {
    throw new Error("O mapa de PIDs contém bytes inválidos.");
  }

  const supportedPids: number[] = [];

  for (let byteIndex = 0; byteIndex < data.length; byteIndex++) {
    const byte = data[byteIndex]!;

    for (let bitIndex = 0; bitIndex < 8; bitIndex++) {
      const mask = 1 << (7 - bitIndex);

      const isSupported = (byte & mask) !== 0;

      if (!isSupported) {
        continue;
      }

      const pid = basePid + byteIndex * 8 + bitIndex + 1;

      supportedPids.push(pid);
    }
  }

  return supportedPids;
}

export function parseSupportedPidMessage(
  message: IsoTpMessage,
  expectedBasePid?: number,
): SupportedPidReading {
  const { ecuId, payload } = message;

  if (payload.length !== 6) {
    throw new Error("Comprimento inválido na resposta de PIDs suportados.");
  }

  const [mode, basePid, ...data] = payload;

  if (mode !== MODE_01_RESPONSE) {
    throw new Error("Modo de resposta inválido.");
  }

  if (basePid === undefined) {
    throw new Error("PID base não identificado.");
  }

  const range = SUPPORTED_PID_RANGE_MAP.get(basePid);

  if (!range) {
    throw new Error("Intervalo de PIDs não reconhecido.");
  }

  if (expectedBasePid !== undefined && basePid !== expectedBasePid) {
    throw new Error("O intervalo recebido não corresponde ao solicitado.");
  }

  const supportedPids = decodeSupportedPids(basePid, data);

  const supportedSet = new Set(supportedPids);

  const unsupportedPids = Array.from(
    { length: 32 },
    (_, index) => basePid + index + 1,
  ).filter((pid) => !supportedSet.has(pid));

  return {
    ecuId,
    basePid,
    startPid: range.startPid,
    endPid: range.endPid,
    supportedPids,
    unsupportedPids,
    hasNextRange: supportedSet.has(range.endPid),
    rawData: data,
  };
}

export function parseSupportedPidMessages(
  messages: IsoTpMessage[],
  expectedBasePid?: number,
): SupportedPidsParseResult {
  const result: SupportedPidsParseResult = {
    readings: [],
    errors: [],
  };

  for (const message of messages) {
    try {
      const reading = parseSupportedPidMessage(message, expectedBasePid);

      result.readings.push(reading);
    } catch (error) {
      result.errors.push({
        ecuId: message.ecuId,
        payload: message.payload,
        message:
          error instanceof Error
            ? error.message
            : "Falha ao interpretar PIDs suportados.",
      });
    }
  }

  return result;
}
