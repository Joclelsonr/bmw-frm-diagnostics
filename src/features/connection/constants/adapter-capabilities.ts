import type {
  AdapterCapabilityId,
  AdapterCapabilityStatus,
  AdapterCapabilityDefinition,
} from "../types/adapter-capabilities.types";

export const ADAPTER_CAPABILITIES = {
  identity: {
    id: "identity",
    command: "ATI",
    name: "Identificação",
    description: "Identificação e versão do adaptador.",
  },

  description: {
    id: "description",
    command: "AT@1",
    name: "Descrição",
    description: "Descrição informada pelo adaptador.",
  },

  deviceIdentifier: {
    id: "deviceIdentifier",
    command: "AT@2",
    name: "Identificador",
    description: "Identificador configurado no dispositivo.",
  },

  voltage: {
    id: "voltage",
    command: "ATRV",
    name: "Tensão",
    description: "Tensão medida pelo adaptador.",
  },

  protocol: {
    id: "protocol",
    command: "ATDP",
    name: "Protocolo",
    description: "Descrição do protocolo selecionado.",
  },

  protocolNumber: {
    id: "protocolNumber",
    command: "ATDPN",
    name: "Número do protocolo",
    description: "Identificador do protocolo selecionado.",
  },
} satisfies Record<AdapterCapabilityId, AdapterCapabilityDefinition>;

export const ADAPTER_CAPABILITY_LIST: AdapterCapabilityDefinition[] =
  Object.values(ADAPTER_CAPABILITIES);

export const ADAPTER_CAPABILITY_STATUS_LABELS: Record<
  AdapterCapabilityStatus,
  string
> = {
  unknown: "Inconclusivo",
  supported: "Suportado",
  unsupported: "Não suportado",
  error: "Erro",
};
