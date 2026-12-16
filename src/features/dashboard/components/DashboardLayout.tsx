import type { ReactNode } from "react";

import { FlaskConical } from "lucide-react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { DashboardHeader } from "./DashboardHeader";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardMobileNav } from "./DashboardMobileNav";

import { DASHBOARD_NAVIGATION } from "../constants/navigation.constants";

import type { DashboardNavigationProps } from "../types/navigation.types";

interface DashboardLayoutProps extends DashboardNavigationProps {
  children: ReactNode;
  isMonitoring: boolean;
}

export function DashboardLayout({
  children,
  activeView,
  onNavigate,
  isMonitoring,
}: DashboardLayoutProps) {
  const { status, mode } = useObdConnection();

  const currentPage = DASHBOARD_NAVIGATION.find(
    (item) => item.id === activeView,
  );

  return (
    <div className="dashboard">
      <DashboardHeader status={status} />

      <div className="dashboard-shell">
        <DashboardSidebar
          activeView={activeView}
          onNavigate={onNavigate}
          isMonitoring={isMonitoring}
        />

        <main className="dashboard-content">
          <div className="dashboard-page-heading">
            <h2>{currentPage?.label}</h2>

            <p>{currentPage?.description}</p>
          </div>

          {mode === "mock" && (
            <div className="dashboard-mock-notice">
              <FlaskConical size={18} />
              Modo simulador — dados de demonstração.
            </div>
          )}

          {children}
        </main>
      </div>

      <DashboardMobileNav
        activeView={activeView}
        onNavigate={onNavigate}
        isMonitoring={isMonitoring}
      />
    </div>
  );
}
