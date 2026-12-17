import type { LucideIcon } from "lucide-react";

export type DashboardView =
  | "overview"
  | "sensors"
  | "monitoring"
  | "faults"
  | "modules"
  | "adapter"
  | "terminal";

export interface DashboardNavigationItem {
  id: DashboardView;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
}

export interface DashboardNavigationProps {
  activeView: DashboardView;
  onNavigate: (view: DashboardView) => void;
}
