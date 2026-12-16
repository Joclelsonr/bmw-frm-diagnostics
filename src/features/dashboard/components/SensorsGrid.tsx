import { useState } from "react";

import { Activity, RefreshCw } from "lucide-react";

import { SensorCard } from "./SensorCard";

import { formatTimestamp } from "../utils/dashboard.utils";

import type { ObdPidReading } from "../../diagnostics/types/pid.types";

interface SensorsGridProps {
  readings: ObdPidReading[];
  timestamp: number | null;
  canDiagnose: boolean;
  isLoading: boolean;
  onRefresh: () => Promise<void>;
}

export function SensorsGrid({
  readings,
  timestamp,
  canDiagnose,
  isLoading,
  onRefresh,
}: SensorsGridProps) {
  const [selectedEcu, setSelectedEcu] = useState("all");

  const ecuIds = [...new Set(readings.map((reading) => reading.ecuId))].sort();

  const activeEcu = ecuIds.includes(selectedEcu) ? selectedEcu : "all";

  const filteredReadings =
    activeEcu === "all"
      ? readings
      : readings.filter((reading) => reading.ecuId === activeEcu);

  return (
    <section className="dashboard-card">
      <div className="dashboard-section-header">
        <div className="dashboard-card-header">
          <Activity size={20} />

          <h2>Sensores do veículo</h2>
        </div>

        <button
          type="button"
          className="dashboard-button secondary"
          disabled={!canDiagnose || isLoading}
          onClick={() => void onRefresh()}
        >
          <RefreshCw size={16} />
          Atualizar
        </button>
      </div>

      {readings.length === 0 ? (
        <div className="dashboard-empty">
          <Activity size={32} />

          <strong>Nenhuma leitura disponível</strong>

          <p>
            Consulte os sensores para visualizar os parâmetros retornados pelo
            veículo.
          </p>
        </div>
      ) : (
        <>
          <div className="dashboard-filter-bar">
            <label htmlFor="sensor-ecu">Filtrar por ECU</label>

            <select
              id="sensor-ecu"
              className="dashboard-select"
              value={activeEcu}
              onChange={(event) => setSelectedEcu(event.target.value)}
            >
              <option value="all">Todas as centrais</option>

              {ecuIds.map((ecuId) => (
                <option key={ecuId} value={ecuId}>
                  ECU {ecuId}
                </option>
              ))}
            </select>
          </div>

          <div className="dashboard-sensors-grid">
            {filteredReadings.map((reading, index) => (
              <SensorCard
                key={`${reading.ecuId}-${reading.pid}-${index}`}
                reading={reading}
              />
            ))}
          </div>
        </>
      )}

      <footer className="dashboard-card-footer">
        Última consulta: {formatTimestamp(timestamp)}
      </footer>
    </section>
  );
}
