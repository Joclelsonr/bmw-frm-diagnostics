export const MOCK_OBD_RESPONSES: Record<string, string> = {
  // Informações do adaptador
  ATZ: "ELM327 v2.1",
  ATI: "ELM327 v2.1",
  ATRV: "12.0V",
  ATDP: "AUTO, ISO 15765-4 (CAN 11/500)",
  ATDPN: "A6",

  // PIDs suportados
  "0100": ["7E8 06 41 00 BF 9E A8 93", "7EC 06 41 00 80 18 00 11"].join("\r"),

  "0120": ["7E8 06 41 20 80 00 00 01", "7EC 06 41 20 00 00 00 01"].join("\r"),

  "0140": ["7E8 06 41 40 40 00 00 00", "7EC 06 41 40 40 00 00 00"].join("\r"),

  // Rotação do motor
  "010C": ["7E8 04 41 0C 00 00", "7EC 04 41 0C 00 00"].join("\r"),

  // Velocidade
  "010D": ["7EC 03 41 0D 00", "7E8 03 41 0D 00"].join("\r"),

  // Temperatura do líquido de arrefecimento
  "0105": "7E8 03 41 05 70",

  // Temperatura do ar de admissão
  "010F": "7E8 03 41 0F 63",

  // Posição da borboleta
  "0111": "7E8 03 41 11 26",

  // Tensão das centrais
  "0142": ["7EC 04 41 42 28 E8", "7E8 04 41 42 2A FA"].join("\r"),

  // Códigos de falhas
  "03": [
    "7E8 10 0A 43 04 03 00 01 71",
    "7E8 21 05 62 C1 00",
    "7EC 02 43 00",
  ].join("\r"),

  "07": ["7E8 04 47 01 05 62", "7EC 02 47 00"].join("\r"),

  "0A": ["7E8 02 4A 00", "7EC 02 4A 00"].join("\r"),

  // VIN
  "0902": [
    "7E8 10 14 49 02 01 57 42 41",
    "7E8 21 56 4C 33 31 30 30 42",
    "7E8 22 56 4E 38 32 31 35 30",
  ].join("\r"),

  "AT@1": "OBDII to RS232 Interpreter",
  "AT@2": "MOCK-ELM327-001",
};
