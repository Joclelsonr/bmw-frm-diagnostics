import type { DtcCommand, DtcDefinition, DtcStatus } from "../types/dtc.types";

export const DTC_COMMANDS = {
  stored: "03",
  pending: "07",
  permanent: "0A",
} as const satisfies Record<DtcStatus, DtcCommand>;

export const DTC_RESPONSE_MODES = new Map<number, DtcStatus>([
  [0x43, "stored"],
  [0x47, "pending"],
  [0x4a, "permanent"],
]);

export const DTC_STATUS_LABELS: Record<DtcStatus, string> = {
  stored: "Armazenada",
  pending: "Pendente",
  permanent: "Permanente",
};

export const OBD_DTCS: Record<string, DtcDefinition> = {
  P0100: {
    description: "Falha no circuito do sensor de fluxo de ar.",
  },

  P0115: {
    description:
      "Falha no circuito do sensor de temperatura do líquido de arrefecimento.",
  },

  P0171: {
    description: "Mistura excessivamente pobre no banco 1.",
  },

  P0172: {
    description: "Mistura excessivamente rica no banco 1.",
  },

  P0300: {
    description: "Falha de combustão aleatória ou em múltiplos cilindros.",
  },

  P0301: {
    description: "Falha de combustão no cilindro 1.",
  },

  P0302: {
    description: "Falha de combustão no cilindro 2.",
  },

  P0303: {
    description: "Falha de combustão no cilindro 3.",
  },

  P0304: {
    description: "Falha de combustão no cilindro 4.",
  },

  P0420: {
    description: "Eficiência do catalisador abaixo do limite no banco 1.",
  },

  P0562: {
    description: "Tensão do sistema abaixo do limite.",
  },

  P0563: {
    description: "Tensão do sistema acima do limite.",
  },

  U0100: {
    description: "Perda de comunicação com o módulo de controle do motor.",
  },

  U0140: {
    description: "Perda de comunicação com o módulo de controle da carroceria.",
  },
};
