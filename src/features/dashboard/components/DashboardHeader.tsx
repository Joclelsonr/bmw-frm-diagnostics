import { CarFront } from "lucide-react";

import { CONNECTION_STATUS_LABELS } from "../constants/dashboard.constants";

import type { ObdConnectionStatus } from "../../connection/types/obd.types";

interface DashboardHeaderProps {
  status: ObdConnectionStatus;
}

export function DashboardHeader({ status }: DashboardHeaderProps) {
  return (
    <header className="dashboard-header">
      <div className="dashboard-brand">
        <div className="dashboard-brand-icon">
          <CarFront size={26} />
        </div>

        <div>
          <h1>BMW FRM Diagnostics</h1>

          <p>Central de diagnóstico automotivo</p>
        </div>
      </div>

      <div className={`dashboard-status ${status}`}>
        <span className="dashboard-status-dot" />

        {CONNECTION_STATUS_LABELS[status]}
      </div>
    </header>
  );
}
