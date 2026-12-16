import type { CanFrame } from "../types/can.types";

import type {
  IsoTpFrameType,
  IsoTpMessage,
  IsoTpParseResult,
  IsoTpPendingMessage,
} from "../types/iso-tp.types";

export function getIsoTpFrameType(frame: CanFrame): IsoTpFrameType {
  const pci = frame.bytes[0];

  if (pci === undefined) {
    throw new Error("Quadro CAN sem dados.");
  }

  const frameType = pci >> 4;

  switch (frameType) {
    case 0x0:
      return "single";

    case 0x1:
      return "first";

    case 0x2:
      return "consecutive";

    case 0x3:
      return "flow-control";

    default:
      throw new Error("Tipo de quadro ISO-TP inválido.");
  }
}

function parseSingleFrame(frame: CanFrame): IsoTpMessage {
  const pci = frame.bytes[0]!;

  const totalLength = pci & 0x0f;

  if (
    totalLength === 0 ||
    totalLength > 7 ||
    totalLength > frame.bytes.length - 1
  ) {
    throw new Error("Comprimento inválido no Single Frame.");
  }

  return {
    ecuId: frame.ecuId,
    type: "single",
    totalLength,
    payload: frame.bytes.slice(1, totalLength + 1),
    frames: [frame],
  };
}

function parseFirstFrame(frame: CanFrame): IsoTpPendingMessage {
  if (frame.bytes.length !== 8) {
    throw new Error("First Frame incompleto.");
  }

  const firstByte = frame.bytes[0]!;
  const secondByte = frame.bytes[1]!;

  const totalLength = ((firstByte & 0x0f) << 8) | secondByte;

  if (totalLength <= 7) {
    throw new Error("Comprimento inválido no First Frame.");
  }

  return {
    ecuId: frame.ecuId,
    totalLength,
    payload: frame.bytes.slice(2),
    nextSequence: 1,
    frames: [frame],
  };
}

function appendConsecutiveFrame(
  pending: IsoTpPendingMessage,
  frame: CanFrame,
): void {
  const pci = frame.bytes[0]!;

  const sequence = pci & 0x0f;

  if (sequence !== pending.nextSequence) {
    throw new Error(
      `Sequência inválida. Esperado: ${pending.nextSequence}, recebido: ${sequence}.`,
    );
  }

  const data = frame.bytes.slice(1);

  if (data.length === 0) {
    throw new Error("Consecutive Frame sem dados.");
  }

  const remaining = pending.totalLength - pending.payload.length;

  if (remaining > data.length && data.length !== 7) {
    throw new Error("Consecutive Frame intermediário incompleto.");
  }

  pending.payload.push(...data);

  pending.frames.push(frame);

  pending.nextSequence = (sequence + 1) & 0x0f;
}

function completeMessage(pending: IsoTpPendingMessage): IsoTpMessage {
  return {
    ecuId: pending.ecuId,
    type: "multi",
    totalLength: pending.totalLength,
    payload: pending.payload.slice(0, pending.totalLength),
    frames: [...pending.frames],
  };
}

export function parseIsoTpFrames(frames: CanFrame[]): IsoTpParseResult {
  const result: IsoTpParseResult = {
    messages: [],
    errors: [],
  };

  const pendingMessages = new Map<string, IsoTpPendingMessage>();

  for (const frame of frames) {
    try {
      const type = getIsoTpFrameType(frame);

      switch (type) {
        case "single": {
          if (pendingMessages.has(frame.ecuId)) {
            result.errors.push({
              ecuId: frame.ecuId,
              message: "Mensagem anterior interrompida por um Single Frame.",
            });

            pendingMessages.delete(frame.ecuId);
          }

          result.messages.push(parseSingleFrame(frame));

          break;
        }

        case "first": {
          if (pendingMessages.has(frame.ecuId)) {
            result.errors.push({
              ecuId: frame.ecuId,
              message:
                "Mensagem anterior interrompida por um novo First Frame.",
            });
          }

          const pending = parseFirstFrame(frame);

          pendingMessages.set(frame.ecuId, pending);

          break;
        }

        case "consecutive": {
          const pending = pendingMessages.get(frame.ecuId);

          if (!pending) {
            throw new Error(
              "Consecutive Frame sem First Frame correspondente.",
            );
          }

          appendConsecutiveFrame(pending, frame);

          if (pending.payload.length >= pending.totalLength) {
            result.messages.push(completeMessage(pending));

            pendingMessages.delete(frame.ecuId);
          }

          break;
        }

        case "flow-control": {
          // Quadro de controle, não contém
          // payload de diagnóstico.
          break;
        }
      }
    } catch (error) {
      pendingMessages.delete(frame.ecuId);

      result.errors.push({
        ecuId: frame.ecuId,
        raw: frame.raw,
        message:
          error instanceof Error
            ? error.message
            : "Falha ao interpretar quadro ISO-TP.",
      });
    }
  }

  for (const pending of pendingMessages.values()) {
    result.errors.push({
      ecuId: pending.ecuId,
      message: `Mensagem incompleta. Esperado: ${pending.totalLength} bytes, recebido: ${pending.payload.length}.`,
    });
  }

  return result;
}
