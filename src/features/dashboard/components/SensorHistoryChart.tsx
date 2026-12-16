import { formatNumber, formatTimestamp } from "../utils/dashboard.utils";

import type { LiveSensorSeries } from "../../diagnostics/types/live-sensors.types";

interface SensorHistoryChartProps {
  series: LiveSensorSeries;
}

const WIDTH = 360;
const HEIGHT = 150;

const PADDING = {
  top: 15,
  right: 12,
  bottom: 24,
  left: 48,
};

export function SensorHistoryChart({ series }: SensorHistoryChartProps) {
  const { samples } = series;

  const latest = samples.at(-1);

  if (!latest) {
    return null;
  }

  const values = samples.map((sample) => sample.value);

  const min = Math.min(...values);
  const max = Math.max(...values);

  const padding =
    max === min ? Math.max(Math.abs(max) * 0.05, 0.1) : (max - min) * 0.1;

  const lowerBound = min - padding;
  const upperBound = max + padding;

  const range = upperBound - lowerBound;

  const chartWidth = WIDTH - PADDING.left - PADDING.right;

  const chartHeight = HEIGHT - PADDING.top - PADDING.bottom;

  const firstTimestamp = samples[0]?.timestamp ?? latest.timestamp;

  const timeRange = Math.max(latest.timestamp - firstTimestamp, 1);

  function getX(timestamp: number): number {
    return (
      PADDING.left + ((timestamp - firstTimestamp) / timeRange) * chartWidth
    );
  }

  function getY(value: number): number {
    return (
      PADDING.top + chartHeight - ((value - lowerBound) / range) * chartHeight
    );
  }

  const points = samples
    .map((sample) => `${getX(sample.timestamp)},${getY(sample.value)}`)
    .join(" ");

  const ticks = Array.from(
    { length: 4 },
    (_, index) => lowerBound + (range / 3) * index,
  );

  const average =
    values.reduce((total, value) => total + value, 0) / values.length;

  return (
    <article className="dashboard-history-card">
      <div className="dashboard-history-header">
        <span>{series.name}</span>

        <small>ECU {series.ecuId}</small>
      </div>

      <div className="dashboard-sensor-value">
        <strong>{formatNumber(latest.value)}</strong>

        <span>{series.unit}</span>
      </div>

      <svg
        className="dashboard-history-chart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Histórico de ${series.name}, ECU ${series.ecuId}`}
      >
        {ticks.map((tick, index) => (
          <g key={index}>
            <line
              x1={PADDING.left}
              x2={WIDTH - PADDING.right}
              y1={getY(tick)}
              y2={getY(tick)}
              stroke="#334155"
              strokeDasharray="4 4"
            />

            <text
              x={PADDING.left - 8}
              y={getY(tick) + 4}
              textAnchor="end"
              fill="#94a3b8"
              fontSize="10"
            >
              {formatNumber(tick)}
            </text>
          </g>
        ))}

        <polyline
          points={points}
          fill="none"
          stroke="#60a5fa"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        <circle
          cx={getX(latest.timestamp)}
          cy={getY(latest.value)}
          r="3"
          fill="#60a5fa"
        />

        <text x={PADDING.left} y={HEIGHT - 4} fill="#94a3b8" fontSize="10">
          {formatTimestamp(firstTimestamp)}
        </text>

        {samples.length > 1 && (
          <text
            x={WIDTH - PADDING.right}
            y={HEIGHT - 4}
            textAnchor="end"
            fill="#94a3b8"
            fontSize="10"
          >
            {formatTimestamp(latest.timestamp)}
          </text>
        )}
      </svg>

      <div className="dashboard-history-stats">
        <div>
          <small>Mínimo</small>

          <strong>{formatNumber(min)}</strong>
        </div>

        <div>
          <small>Média</small>

          <strong>{formatNumber(average)}</strong>
        </div>

        <div>
          <small>Máximo</small>

          <strong>{formatNumber(max)}</strong>
        </div>
      </div>

      <footer className="dashboard-card-footer">
        {samples.length} amostras
      </footer>
    </article>
  );
}
