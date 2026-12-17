import type {
  BmwModuleDefinition,
  BmwModuleId,
  BmwModuleState,
} from "../types/bmw-module.types";

export const BMW_MODULES = {
  DME: {
    id: "DME",
    name: "Digital Motor Electronics",
    description: "Gerenciamento eletrônico do motor.",
    category: "powertrain",
  },

  EGS: {
    id: "EGS",
    name: "Electronic Gearbox Control",
    description: "Gerenciamento da transmissão automática.",
    category: "powertrain",
  },

  DSC: {
    id: "DSC",
    name: "Dynamic Stability Control",
    description: "Controle de estabilidade, tração e ABS.",
    category: "chassis",
  },

  CAS: {
    id: "CAS",
    name: "Car Access System",
    description: "Controle de acesso e autorização de partida.",
    category: "body",
  },

  JBE: {
    id: "JBE",
    name: "Junction Box Electronics",
    description: "Distribuição elétrica e funções da carroceria.",
    category: "body",
  },

  KOMBI: {
    id: "KOMBI",
    name: "Instrument Cluster",
    description: "Painel de instrumentos do veículo.",
    category: "body",
  },

  FRM: {
    id: "FRM",
    name: "Footwell Module",
    description: "Controle de iluminação, vidros e funções da carroceria.",
    category: "body",
  },

  IHKA: {
    id: "IHKA",
    name: "Integrated Heating and Air Conditioning",
    description: "Gerenciamento do sistema de climatização.",
    category: "comfort",
  },

  MRS: {
    id: "MRS",
    name: "Multiple Restraint System",
    description: "Controle dos airbags e sistemas de retenção.",
    category: "safety",
  },
} satisfies Record<BmwModuleId, BmwModuleDefinition>;

export const BMW_MODULE_LIST: BmwModuleDefinition[] =
  Object.values(BMW_MODULES);

export const BMW_MODULE_MAP = new Map<BmwModuleId, BmwModuleDefinition>(
  BMW_MODULE_LIST.map((module) => [module.id, module]),
);

export function createInitialBmwModules(): BmwModuleState[] {
  return BMW_MODULE_LIST.map((module) => ({
    moduleId: module.id,
    status: "unknown",
    identification: null,
    lastCheckedAt: null,
    error: null,
  }));
}
