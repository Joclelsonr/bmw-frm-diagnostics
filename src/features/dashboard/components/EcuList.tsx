import { useState } from "react";

import { ChevronDown, ChevronUp, Cpu, RefreshCw } from "lucide-react";

import { formatTimestamp, toHex } from "../utils/dashboard.utils";

import type { SupportedPidReading } from "../../diagnostics/types/supported-pids.types";

interface EcuListProps {
  ecuIds: string[];
  supportedPids: SupportedPidReading[];
  timestamp: number | null;
  canDiagnose: boolean;
  isLoading: boolean;
  onRefresh: () => Promise<void>;
}

export function EcuList({
  ecuIds,
  supportedPids,
  timestamp,
  canDiagnose,
  isLoading,
  onRefresh,
}: EcuListProps) {
  const [expandedEcus, setExpandedEcus] = useState<string[]>([]);

  function toggleEcu(ecuId: string) {
    setExpandedEcus((previous) =>
      previous.includes(ecuId)
        ? previous.filter((id) => id !== ecuId)
        : [...previous, ecuId],
    );
  }

  return (
    <section className="dashboard-card">
      <div className="dashboard-section-header">
        <div className="dashboard-card-header">
          <Cpu size={20} />

          <h2>Centrais eletrônicas</h2>
        </div>

        <button
          type="button"
          className="dashboard-button secondary"
          disabled={!canDiagnose || isLoading}
          onClick={() => void onRefresh()}
        >
          <RefreshCw size={16} />
          Descobrir PIDs
        </button>
      </div>

      {ecuIds.length === 0 && (
        <div className="dashboard-empty">
          <Cpu size={32} />

          <strong>Nenhuma central identificada</strong>

          <p>Execute uma consulta de diagnóstico.</p>
        </div>
      )}

      <div className="dashboard-ecu-list">
        {ecuIds.map((ecuId) => {
          const ranges = supportedPids
            .filter((reading) => reading.ecuId === ecuId)
            .sort((a, b) => a.basePid - b.basePid);

          const pids = new Set(ranges.flatMap((range) => range.supportedPids));

          const isExpanded = expandedEcus.includes(ecuId);

          return (
            <article key={ecuId} className="dashboard-ecu-card">
              <button
                type="button"
                className="dashboard-ecu-toggle"
                aria-expanded={isExpanded}
                onClick={() => toggleEcu(ecuId)}
              >
                <div className="dashboard-sensor-icon">
                  <Cpu size={24} />
                </div>

                <div className="dashboard-ecu-info">
                  <strong>ECU {ecuId}</strong>

                  <small>
                    {ranges.length > 0
                      ? `${pids.size} PIDs anunciados`
                      : "PIDs ainda não identificados"}
                  </small>
                </div>

                {isExpanded ? (
                  <ChevronUp size={20} />
                ) : (
                  <ChevronDown size={20} />
                )}
              </button>

              {isExpanded && (
                <div className="dashboard-ecu-content">
                  <p className="dashboard-muted">
                    Identificador CAN de resposta: {ecuId}
                  </p>

                  {ranges.length === 0 && (
                    <p className="dashboard-muted">
                      Nenhum intervalo disponível.
                    </p>
                  )}

                  {ranges.map((range) => (
                    <div key={range.basePid} className="dashboard-ecu-range">
                      <h3>
                        Intervalo {toHex(range.startPid)}
                        {" — "}
                        {toHex(range.endPid)}
                      </h3>

                      <div className="dashboard-pid-grid">
                        {Array.from({ length: 32 }, (_, index) => {
                          const pid = range.startPid + index;

                          const isSupported = range.supportedPids.includes(pid);

                          return (
                            <span
                              key={pid}
                              title={
                                isSupported ? "Anunciado" : "Não anunciado"
                              }
                              className={
                                isSupported
                                  ? "dashboard-pid active"
                                  : "dashboard-pid"
                              }
                            >
                              {toHex(pid)}
                            </span>
                          );
                        })}
                      </div>

                      <small>
                        {range.hasNextRange
                          ? "Próximo intervalo anunciado"
                          : "Último intervalo anunciado"}
                      </small>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>

      <footer className="dashboard-card-footer">
        Última descoberta: {formatTimestamp(timestamp)}
      </footer>
    </section>
  );
}
