import { SENSOR_ICONS } from "../constants/dashboard.constants";

import { formatNumber } from "../utils/dashboard.utils";

import type { ObdPidReading } from "../../diagnostics/types/pid.types";

interface SensorCardProps {
  reading: ObdPidReading;
}

export function SensorCard({ reading }: SensorCardProps) {
  const Icon = SENSOR_ICONS[reading.key];

  return (
    <article className="dashboard-sensor-card">
      <div className="dashboard-sensor-header">
        <div className="dashboard-sensor-icon">
          <Icon size={22} />
        </div>

        <span className="dashboard-ecu-tag">ECU {reading.ecuId}</span>
      </div>

      <span className="dashboard-sensor-name">{reading.name}</span>

      <div className="dashboard-sensor-value">
        <strong>{formatNumber(reading.value)}</strong>

        <span>{reading.unit}</span>
      </div>

      <footer className="dashboard-sensor-footer">PID {reading.pid}</footer>
    </article>
  );
}
