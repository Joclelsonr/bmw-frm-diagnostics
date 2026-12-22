import {
  MOCK_CAN_VEHICLE_PROTOCOL,
  MOCK_CAN_FUNCTIONAL_HEADER,
  MOCK_CAN_RESPONSE_HEADERS,
} from "../constants/mock-can-configuration";

import type { MockCanConfigurationState } from "../types/mock-can-configuration.types";

function getResponseHeader(frame: string): string {
  return frame.trim().split(/\s+/)[0].toUpperCase();
}

function getFrameType(frame: string): number | null {
  const parts = frame.trim().split(/\s+/);

  const pci = parts[1];

  if (!pci || !/^[0-9A-Fa-f]{2}$/.test(pci)) {
    return null;
  }

  return Number.parseInt(pci, 16) >> 4;
}

export function filterMockCanResponse(
  response: string,
  configuration: MockCanConfigurationState,
): string {
  if (configuration.activeProtocol !== MOCK_CAN_VEHICLE_PROTOCOL) {
    return "NO DATA";
  }

  let frames = response
    .split(/[\r\n]+/)
    .map((frame) => frame.trim())
    .filter(Boolean);

  const transmitHeader = configuration.transmitHeader?.hex;

  const receiveAddress = configuration.receiveAddress?.hex;

  // Simula o endereçamento do veículo virtual.
  if (transmitHeader && transmitHeader !== MOCK_CAN_FUNCTIONAL_HEADER) {
    const expectedResponse =
      MOCK_CAN_RESPONSE_HEADERS[
        transmitHeader as keyof typeof MOCK_CAN_RESPONSE_HEADERS
      ];

    if (!expectedResponse) {
      return "NO DATA";
    }

    frames = frames.filter(
      (frame) => getResponseHeader(frame) === expectedResponse,
    );
  }

  // Aplica o filtro personalizado de recebimento.
  if (receiveAddress) {
    frames = frames.filter(
      (frame) => getResponseHeader(frame) === receiveAddress,
    );
  }

  // Sem Flow Control automático, não simulamos
  // o recebimento dos Consecutive Frames.
  if (!configuration.flowControl.automatic) {
    frames = frames.filter((frame) => getFrameType(frame) !== 0x2);
  }

  return frames.length > 0 ? frames.join("\r") : "NO DATA";
}
