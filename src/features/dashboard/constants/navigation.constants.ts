import {
  Cpu,
  Gauge,
  ScanLine,
  Activity,
  Terminal,
  LayoutDashboard,
  Bluetooth,
} from "lucide-react";

import type { DashboardNavigationItem } from "../types/navigation.types";

export const DASHBOARD_NAVIGATION = [
  {
    id: "overview",
    label: "Visão geral",
    shortLabel: "Início",
    description: "Informações gerais e diagnóstico do veículo",
    icon: LayoutDashboard,
  },
  {
    id: "sensors",
    label: "Sensores do veículo",
    shortLabel: "Sensores",
    description: "Parâmetros retornados pelas centrais eletrônicas",
    icon: Gauge,
  },
  {
    id: "monitoring",
    label: "Monitoramento",
    shortLabel: "Monitor",
    description: "Acompanhamento dos sensores em tempo real",
    icon: Activity,
  },
  {
    id: "faults",
    label: "Códigos de falha",
    shortLabel: "Falhas",
    description: "Consulta de códigos de falha OBD-II",
    icon: ScanLine,
  },
  {
    id: "modules",
    label: "Módulos eletrônicos",
    shortLabel: "Módulos",
    description: "Centrais identificadas e parâmetros anunciados",
    icon: Cpu,
  },
  {
    id: "adapter",
    label: "Adaptador OBD-II",
    shortLabel: "Adaptador",
    description: "Identificação e investigação das capacidades do adaptador",
    icon: Bluetooth,
  },
  {
    id: "terminal",
    label: "Terminal OBD-II",
    shortLabel: "Terminal",
    description: "Comunicação direta com o adaptador ELM327",
    icon: Terminal,
  },
] satisfies DashboardNavigationItem[];
