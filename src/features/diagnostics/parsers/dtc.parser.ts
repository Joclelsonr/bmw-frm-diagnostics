import { DTC_RESPONSE_MODES, OBD_DTCS } from "../constants/obd-dtcs";

import type {
  DtcStatus,
  DtcReading,
  DtcCategory,
  DtcParseResult,
  DtcModuleReading,
} from "../types/dtc.types";
import type { IsoTpMessage } from "../types/iso-tp.types";

const DTC_PREFIXES = ["P", "C", "B", "U"] as const;

const DTC_CATEGORIES: readonly DtcCategory[] = [
  "powertrain",
  "chassis",
  "body",
  "network",
];

export function decodeDtc(firstByte: number, secondByte: number): string {
  if (
    !Number.isInteger(firstByte) ||
    !Number.isInteger(secondByte) ||
    firstByte < 0 ||
    firstByte > 255 ||
    secondByte < 0 ||
    secondByte > 255
  ) {
    throw new Error("Bytes DTC inválidos.");
  }

  const category = (firstByte >> 6) & 0x03;

  const firstDigit = (firstByte >> 4) & 0x03;

  const secondDigit = firstByte & 0x0f;

  const remainingDigits = secondByte
    .toString(16)
    .toUpperCase()
    .padStart(2, "0");

  return (
    DTC_PREFIXES[category]! +
    firstDigit.toString() +
    secondDigit.toString(16).toUpperCase() +
    remainingDigits
  );
}

export function parseDtcMessage(
  message: IsoTpMessage,
  expectedStatus?: DtcStatus,
): DtcModuleReading {
  const { ecuId, payload } = message;

  if (payload.length < 2) {
    throw new Error("Payload DTC incompleto.");
  }

  const [mode, count, ...data] = payload;

  const status = DTC_RESPONSE_MODES.get(mode!);

  if (!status) {
    throw new Error("Modo de resposta DTC inválido.");
  }

  if (expectedStatus !== undefined && status !== expectedStatus) {
    throw new Error("O tipo de resposta DTC não corresponde ao solicitado.");
  }

  const expectedLength = count! * 2;

  if (data.length !== expectedLength) {
    throw new Error(
      `Quantidade de bytes DTC inválida. ` +
        `Esperado: ${expectedLength}, ` +
        `recebido: ${data.length}.`,
    );
  }

  const codes: DtcReading[] = [];

  for (let index = 0; index < data.length; index += 2) {
    const firstByte = data[index]!;
    const secondByte = data[index + 1]!;

    if (firstByte === 0 && secondByte === 0) {
      throw new Error("Código DTC nulo dentro da lista de falhas.");
    }

    const code = decodeDtc(firstByte, secondByte);

    const categoryIndex = (firstByte >> 6) & 0x03;

    codes.push({
      ecuId,
      code,
      category: DTC_CATEGORIES[categoryIndex]!,
      status,
      description: OBD_DTCS[code]?.description ?? null,
      rawData: [firstByte, secondByte],
    });
  }

  return {
    ecuId,
    status,
    count: codes.length,
    codes,
  };
}

export function parseDtcMessages(
  messages: IsoTpMessage[],
  expectedStatus?: DtcStatus,
): DtcParseResult {
  const result: DtcParseResult = {
    modules: [],
    errors: [],
  };

  for (const message of messages) {
    try {
      const module = parseDtcMessage(message, expectedStatus);

      result.modules.push(module);
    } catch (error) {
      result.errors.push({
        ecuId: message.ecuId,
        payload: message.payload,
        message:
          error instanceof Error ? error.message : "Falha ao interpretar DTC.",
      });
    }
  }

  return result;
}
