import { OBD_PID_MAP } from "../constants/obd-pids";

import type { IsoTpMessage } from "../types/iso-tp.types";

import type { ObdPidReading, ObdPidParseResult } from "../types/pid.types";

const MODE_01_RESPONSE = 0x41;

export function parsePidMessage(message: IsoTpMessage): ObdPidReading {
  const { ecuId, payload } = message;

  if (payload.length < 2) {
    throw new Error("Payload OBD-II incompleto.");
  }

  const [mode, pid, ...data] = payload;

  if (mode !== MODE_01_RESPONSE) {
    throw new Error("A mensagem não é uma resposta do modo 01.");
  }

  if (pid === undefined) {
    throw new Error("PID não identificado.");
  }

  const definition = OBD_PID_MAP.get(pid);

  const hexadecimalPid = pid.toString(16).toUpperCase().padStart(2, "0");

  if (!definition) {
    throw new Error(`PID ${hexadecimalPid} ainda não implementado.`);
  }

  if (data.length !== definition.dataLength) {
    throw new Error(
      `Quantidade de bytes inválida para o PID ${hexadecimalPid}. ` +
        `Esperado: ${definition.dataLength}, ` +
        `recebido: ${data.length}.`,
    );
  }

  const value = definition.decode(data);

  if (!Number.isFinite(value)) {
    throw new Error(`Valor inválido para o PID ${hexadecimalPid}.`);
  }

  return {
    ecuId,
    pid: hexadecimalPid,
    key: definition.key,
    name: definition.name,
    value,
    unit: definition.unit,
    rawData: data,
  };
}

export function parsePidMessages(
  messages: IsoTpMessage[],
  expectedPid?: number,
): ObdPidParseResult {
  const result: ObdPidParseResult = {
    readings: [],
    errors: [],
  };

  for (const message of messages) {
    try {
      const reading = parsePidMessage(message);

      if (
        expectedPid !== undefined &&
        Number.parseInt(reading.pid, 16) !== expectedPid
      ) {
        throw new Error("O PID recebido não corresponde ao solicitado.");
      }

      result.readings.push(reading);
    } catch (error) {
      result.errors.push({
        ecuId: message.ecuId,
        payload: message.payload,
        message:
          error instanceof Error ? error.message : "Falha ao interpretar PID.",
      });
    }
  }

  return result;
}
