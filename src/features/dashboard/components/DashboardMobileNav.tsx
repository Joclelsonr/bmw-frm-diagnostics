import { DASHBOARD_NAVIGATION } from "../constants/navigation.constants";

import type { DashboardNavigationProps } from "../types/navigation.types";

interface DashboardMobileNavProps extends DashboardNavigationProps {
  isMonitoring: boolean;
}

export function DashboardMobileNav({
  activeView,
  onNavigate,
  isMonitoring,
}: DashboardMobileNavProps) {
  return (
    <nav className="dashboard-mobile-nav" aria-label="Navegação mobile">
      {DASHBOARD_NAVIGATION.map((item) => {
        const Icon = item.icon;

        const isActive = activeView === item.id;

        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? "page" : undefined}
            className={`dashboard-mobile-nav-item ${isActive ? "active" : ""}`}
            onClick={() => onNavigate(item.id)}
          >
            <div className="dashboard-mobile-nav-icon">
              <Icon size={21} />

              {item.id === "monitoring" && isMonitoring && (
                <span className="dashboard-live-dot" />
              )}
            </div>

            <span>{item.shortLabel}</span>
          </button>
        );
      })}
    </nav>
  );
}
