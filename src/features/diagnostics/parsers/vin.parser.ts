import type { IsoTpMessage } from "../types/iso-tp.types";

import type { VinReading, VinParseResult } from "../types/vin.types";

const VIN_RESPONSE_MODE = 0x49;

const VIN_PID = 0x02;

const VIN_LENGTH = 17;

const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/;

export function isValidVin(vin: string): boolean {
  return VIN_PATTERN.test(vin);
}

export function parseVinMessage(message: IsoTpMessage): VinReading {
  const { ecuId, payload } = message;

  if (payload.length < 3) {
    throw new Error("Payload VIN incompleto.");
  }

  const [mode, pid, recordNumber, ...data] = payload;

  if (mode !== VIN_RESPONSE_MODE) {
    throw new Error("A mensagem não é uma resposta do modo 09.");
  }

  if (pid !== VIN_PID) {
    throw new Error("A mensagem não corresponde ao PID do VIN.");
  }

  if (recordNumber !== 0x01) {
    throw new Error("Número de registro VIN inválido.");
  }

  if (data.length !== VIN_LENGTH) {
    throw new Error(
      `Comprimento VIN inválido. ` +
        `Esperado: ${VIN_LENGTH}, ` +
        `recebido: ${data.length}.`,
    );
  }

  const vin = String.fromCharCode(...data);

  if (!isValidVin(vin)) {
    throw new Error(`VIN contém caracteres inválidos: ${vin}`);
  }

  return {
    ecuId,
    vin,
    recordNumber,
    wmi: vin.slice(0, 3),
    vds: vin.slice(3, 9),
    vis: vin.slice(9, 17),
    rawData: data,
  };
}

export function parseVinMessages(messages: IsoTpMessage[]): VinParseResult {
  const result: VinParseResult = {
    readings: [],
    errors: [],
  };

  for (const message of messages) {
    try {
      const reading = parseVinMessage(message);

      result.readings.push(reading);
    } catch (error) {
      result.errors.push({
        ecuId: message.ecuId,
        payload: message.payload,
        message:
          error instanceof Error ? error.message : "Falha ao interpretar VIN.",
      });
    }
  }

  return result;
}
