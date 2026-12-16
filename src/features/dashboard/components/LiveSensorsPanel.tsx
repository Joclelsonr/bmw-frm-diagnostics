import { Activity, Play, Square, Trash2 } from "lucide-react";

import { OBD_PID_LIST } from "../../diagnostics/constants/obd-pids";
import { SENSOR_ICONS } from "../constants/dashboard.constants";

import { formatTimestamp } from "../utils/dashboard.utils";

import { SensorHistoryChart } from "./SensorHistoryChart";

import type { useLiveSensors } from "../../diagnostics/hooks/useLiveSensors";
import type { LiveSensorInterval } from "../../diagnostics/types/live-sensors.types";

interface LiveSensorsPanelProps {
  monitoring: ReturnType<typeof useLiveSensors>;
  canDiagnose: boolean;
  isLoading: boolean;
}

const INTERVALS: LiveSensorInterval[] = [1000, 2000, 3000, 5000, 10000];

export function LiveSensorsPanel({
  monitoring,
  canDiagnose,
  isLoading,
}: LiveSensorsPanelProps) {
  const {
    isRunning,
    config,
    history,
    cycleCount,
    lastUpdate,
    error,

    start,
    stop,
    changeInterval,
    toggleSensor,
    clearHistory,
  } = monitoring;

  const series = Object.values(history);

  return (
    <section className="dashboard-card">
      <div className="dashboard-section-header">
        <div className="dashboard-card-header">
          <Activity size={20} />

          <h2>Monitoramento em tempo real</h2>
        </div>

        <div className={`dashboard-status ${isRunning ? "connected" : ""}`}>
          <span className="dashboard-status-dot" />

          {isRunning ? "Monitorando" : "Parado"}
        </div>
      </div>

      <div className="dashboard-live-settings">
        <div className="dashboard-filter-bar">
          <label htmlFor="live-interval">Intervalo entre consultas</label>

          <select
            id="live-interval"
            className="dashboard-select"
            value={config.intervalMs}
            disabled={isRunning}
            onChange={(event) =>
              changeInterval(Number(event.target.value) as LiveSensorInterval)
            }
          >
            {INTERVALS.map((interval) => (
              <option key={interval} value={interval}>
                {interval / 1000} segundos
              </option>
            ))}
          </select>
        </div>

        <p className="dashboard-muted">Selecione os sensores monitorados:</p>

        <div className="dashboard-live-sensor-options">
          {OBD_PID_LIST.map((definition) => {
            const Icon = SENSOR_ICONS[definition.key];

            const selected = config.keys.includes(definition.key);

            return (
              <button
                key={definition.key}
                type="button"
                aria-pressed={selected}
                className={`dashboard-live-option ${selected ? "active" : ""}`}
                disabled={isRunning}
                onClick={() => toggleSensor(definition.key)}
              >
                <Icon size={18} />

                {definition.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="dashboard-actions">
        {isRunning ? (
          <button
            type="button"
            className="dashboard-button danger"
            onClick={stop}
          >
            <Square size={16} />
            Parar monitoramento
          </button>
        ) : (
          <button
            type="button"
            className="dashboard-button primary"
            disabled={!canDiagnose || isLoading || config.keys.length === 0}
            onClick={start}
          >
            <Play size={16} />
            Iniciar monitoramento
          </button>
        )}

        <button
          type="button"
          className="dashboard-button secondary"
          disabled={isRunning || isLoading}
          onClick={clearHistory}
        >
          <Trash2 size={16} />
          Limpar histórico
        </button>
      </div>

      <div className="dashboard-live-stats">
        <div>
          <small>Ciclos executados</small>

          <strong>{cycleCount}</strong>
        </div>

        <div>
          <small>Séries registradas</small>

          <strong>{series.length}</strong>
        </div>

        <div>
          <small>Última leitura válida</small>

          <strong>{formatTimestamp(lastUpdate)}</strong>
        </div>
      </div>

      {error && <p className="dashboard-error">{error}</p>}

      {series.length === 0 ? (
        <div className="dashboard-empty">
          <Activity size={32} />

          <strong>Nenhum histórico disponível</strong>

          <p>
            Inicie o monitoramento para acompanhar as leituras dos sensores.
          </p>
        </div>
      ) : (
        <div className="dashboard-history-grid">
          {series.map((item) => (
            <SensorHistoryChart
              key={`${item.ecuId}-${item.key}`}
              series={item}
            />
          ))}
        </div>
      )}
    </section>
  );
}
