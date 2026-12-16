import {
  Wind,
  Gauge,
  Activity,
  Thermometer,
  BatteryCharging,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";
import type { ObdPidKey } from "../../diagnostics/types/pid.types";
import type { DtcCategory } from "../../diagnostics/types/dtc.types";
import type { ObdConnectionStatus } from "../../connection/types/obd.types";
import type { DiagnosticOperation } from "../../diagnostics/types/vehicle-diagnostics.types";

export const CONNECTION_STATUS_LABELS: Record<ObdConnectionStatus, string> = {
  disconnected: "Desconectado",
  connecting: "Conectando",
  initializing: "Inicializando",
  connected: "Conectado",
  error: "Erro na conexão",
};

export const DIAGNOSTIC_OPERATION_LABELS: Record<DiagnosticOperation, string> =
  {
    vin: "Consultando VIN...",
    sensors: "Consultando sensores...",
    faults: "Consultando falhas...",
    "supported-pids": "Descobrindo PIDs...",
    "full-scan": "Executando diagnóstico...",
    "live-sensors": "Monitorando sensores...",
  };

export const SENSOR_ICONS: Record<ObdPidKey, LucideIcon> = {
  engineRpm: Gauge,
  vehicleSpeed: Gauge,
  coolantTemperature: Thermometer,
  intakeAirTemperature: Wind,
  throttlePosition: Activity,
  controlModuleVoltage: BatteryCharging,
};

export const DTC_CATEGORY_LABELS: Record<DtcCategory, string> = {
  powertrain: "Motor e transmissão",
  chassis: "Chassi",
  body: "Carroceria",
  network: "Rede de comunicação",
};
