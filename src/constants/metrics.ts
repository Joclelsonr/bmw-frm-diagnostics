import { Cpu, Bluetooth, ShieldAlert, BatteryCharging } from "lucide-react";

export const metrics = [
  {
    label: "Conexão OBD",
    value: "Desconectado",
    description: "Nenhum adaptador conectado",
    icon: Bluetooth,
    status: "offline",
  },
  {
    label: "Tensão da bateria",
    value: "--.- V",
    description: "Aguardando leitura",
    icon: BatteryCharging,
    status: "neutral",
  },
  {
    label: "Módulos identificados",
    value: "0",
    description: "Nenhuma leitura realizada",
    icon: Cpu,
    status: "neutral",
  },
  {
    label: "Falhas encontradas",
    value: "--",
    description: "Diagnóstico não executado",
    icon: ShieldAlert,
    status: "neutral",
  },
];
