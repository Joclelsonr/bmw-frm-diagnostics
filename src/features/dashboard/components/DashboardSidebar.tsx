import { Activity, Bluetooth } from "lucide-react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { DASHBOARD_NAVIGATION } from "../constants/navigation.constants";

import type { DashboardNavigationProps } from "../types/navigation.types";

interface DashboardSidebarProps extends DashboardNavigationProps {
  isMonitoring: boolean;
}

export function DashboardSidebar({
  activeView,
  onNavigate,
  isMonitoring,
}: DashboardSidebarProps) {
  const { isConnected, device } = useObdConnection();

  return (
    <aside className="dashboard-sidebar">
      <span className="dashboard-sidebar-label">Diagnóstico</span>

      <nav className="dashboard-navigation" aria-label="Navegação principal">
        {DASHBOARD_NAVIGATION.map((item) => {
          const Icon = item.icon;

          const isActive = activeView === item.id;

          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              className={`dashboard-nav-item ${isActive ? "active" : ""}`}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={19} />

              <span>{item.label}</span>

              {item.id === "monitoring" && isMonitoring && (
                <span className="dashboard-live-dot" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="dashboard-sidebar-footer">
        {isMonitoring && (
          <div className="dashboard-sidebar-monitoring">
            <Activity size={16} />
            Monitoramento ativo
          </div>
        )}

        <div className="dashboard-sidebar-device">
          <Bluetooth size={20} />

          <div>
            <strong>{device?.name ?? "Adaptador OBD-II"}</strong>

            <small className={isConnected ? "dashboard-text-success" : ""}>
              {isConnected ? "Conectado" : "Desconectado"}
            </small>
          </div>
        </div>

        <span className="dashboard-sidebar-version">BMW FRM Diagnostics</span>
      </div>
    </aside>
  );
}
