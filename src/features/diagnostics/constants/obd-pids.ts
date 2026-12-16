import type { ObdPidDefinition, ObdPidKey } from "../types/pid.types";

export const OBD_PIDS = {
  engineRpm: {
    pid: 0x0c,
    command: "010C",
    key: "engineRpm",
    name: "Rotação do motor",
    unit: "rpm",
    dataLength: 2,
    decode: ([a, b]) => (a! * 256 + b!) / 4,
  },

  vehicleSpeed: {
    pid: 0x0d,
    command: "010D",
    key: "vehicleSpeed",
    name: "Velocidade",
    unit: "km/h",
    dataLength: 1,
    decode: ([a]) => a!,
  },

  coolantTemperature: {
    pid: 0x05,
    command: "0105",
    key: "coolantTemperature",
    name: "Temperatura do motor",
    unit: "°C",
    dataLength: 1,
    decode: ([a]) => a! - 40,
  },

  intakeAirTemperature: {
    pid: 0x0f,
    command: "010F",
    key: "intakeAirTemperature",
    name: "Temperatura da admissão",
    unit: "°C",
    dataLength: 1,
    decode: ([a]) => a! - 40,
  },

  throttlePosition: {
    pid: 0x11,
    command: "0111",
    key: "throttlePosition",
    name: "Posição da borboleta",
    unit: "%",
    dataLength: 1,
    decode: ([a]) => (a! * 100) / 255,
  },

  controlModuleVoltage: {
    pid: 0x42,
    command: "0142",
    key: "controlModuleVoltage",
    name: "Tensão da central",
    unit: "V",
    dataLength: 2,
    decode: ([a, b]) => (a! * 256 + b!) / 1000,
  },
} satisfies Record<ObdPidKey, ObdPidDefinition>;

export const OBD_PID_LIST: ObdPidDefinition[] = Object.values(OBD_PIDS);

export const OBD_PID_MAP = new Map<number, ObdPidDefinition>(
  OBD_PID_LIST.map((definition) => [definition.pid, definition]),
);
