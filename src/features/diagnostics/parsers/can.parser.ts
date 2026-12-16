import type { CanFrame, CanParseResult } from "../types/can.types";

const CAN_ID_PATTERN = /^(?:[0-9A-F]{3}|[0-9A-F]{8})$/i;

const HEX_BYTE_PATTERN = /^[0-9A-F]{2}$/i;

const ELM327_MESSAGE_PATTERN =
  /^(?:SEARCHING\.{3}|NO DATA|STOPPED|UNABLE TO CONNECT|CAN ERROR|BUS ERROR|BUS INIT.*|BUFFER FULL|DATA ERROR|ERROR|\?)$/i;

export function parseCanFrame(raw: string): CanFrame {
  const normalized = raw.trim().toUpperCase();

  const [ecuId, ...hexBytes] = normalized.split(/\s+/);

  if (!ecuId || !CAN_ID_PATTERN.test(ecuId)) {
    throw new Error("Identificador CAN inválido.");
  }

  const numericId = Number.parseInt(ecuId, 16);

  const maxId = ecuId.length === 3 ? 0x7ff : 0x1fffffff;

  if (numericId > maxId) {
    throw new Error("Identificador CAN fora do limite.");
  }

  if (hexBytes.length === 0 || hexBytes.length > 8) {
    throw new Error("Quantidade de bytes CAN inválida.");
  }

  const bytes = hexBytes.map((byte) => {
    if (!HEX_BYTE_PATTERN.test(byte)) {
      throw new Error(`Byte hexadecimal inválido: ${byte}`);
    }

    return Number.parseInt(byte, 16);
  });

  return {
    ecuId,
    bytes,
    raw: raw.trim(),
  };
}

export function parseCanResponse(response: string): CanParseResult {
  const result: CanParseResult = {
    frames: [],
    errors: [],
    messages: [],
  };

  const lines = response
    .replace(/>/g, "")
    .replace(/SEARCHING\.{3}/gi, "\nSEARCHING...\n")
    .split(/[\r\n]+/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    if (ELM327_MESSAGE_PATTERN.test(line)) {
      result.messages.push(line);

      continue;
    }

    try {
      const frame = parseCanFrame(line);

      result.frames.push(frame);
    } catch (error) {
      result.errors.push({
        raw: line,
        message:
          error instanceof Error
            ? error.message
            : "Falha ao interpretar quadro CAN.",
      });
    }
  }

  return result;
}
