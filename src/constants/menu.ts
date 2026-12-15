import {
  Cpu,
  Activity,
  CarFront,
  ClipboardList,
  BatteryCharging,
  LayoutDashboard,
} from "lucide-react";

export const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Conexão OBD", icon: CarFront },
  { label: "Diagnóstico", icon: Activity },
  { label: "Bateria", icon: BatteryCharging },
  { label: "Módulo FRM", icon: Cpu },
  { label: "Histórico", icon: ClipboardList },
];
