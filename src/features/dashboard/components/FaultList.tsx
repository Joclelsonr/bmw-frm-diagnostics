import { useState } from "react";

import { AlertTriangle, ScanLine, RefreshCw } from "lucide-react";

import { FaultSummary } from "./FaultSummary";

import { DTC_CATEGORY_LABELS } from "../constants/dashboard.constants";
import { DTC_STATUS_LABELS } from "../../diagnostics/constants/obd-dtcs";

import { formatTimestamp } from "../utils/dashboard.utils";

import type {
  DtcStatus,
  DtcModuleReading,
} from "../../diagnostics/types/dtc.types";

type FaultFilter = "all" | DtcStatus;

interface FaultListProps {
  modules: DtcModuleReading[];
  timestamp: number | null;
  canDiagnose: boolean;
  isLoading: boolean;
  onRefresh: () => Promise<void>;
}

export function FaultList({
  modules,
  timestamp,
  canDiagnose,
  isLoading,
  onRefresh,
}: FaultListProps) {
  const [filter, setFilter] = useState<FaultFilter>("all");

  const selectedModules =
    filter === "all"
      ? modules
      : modules.filter((module) => module.status === filter);

  const codes = selectedModules.flatMap((module) => module.codes);

  return (
    <section className="dashboard-card">
      <div className="dashboard-section-header">
        <div className="dashboard-card-header">
          <ScanLine size={20} />

          <h2>Códigos de falha</h2>
        </div>

        <button
          type="button"
          className="dashboard-button secondary"
          disabled={!canDiagnose || isLoading}
          onClick={() => void onRefresh()}
        >
          <RefreshCw size={16} />
          Consultar
        </button>
      </div>

      <FaultSummary modules={modules} />

      <div className="dashboard-filter-bar">
        <label htmlFor="fault-filter">Tipo de falha</label>

        <select
          id="fault-filter"
          className="dashboard-select"
          value={filter}
          onChange={(event) => setFilter(event.target.value as FaultFilter)}
        >
          <option value="all">Todos os códigos</option>

          <option value="stored">Armazenados</option>

          <option value="pending">Pendentes</option>

          <option value="permanent">Permanentes</option>
        </select>
      </div>

      {selectedModules.length === 0 ? (
        <div className="dashboard-empty">
          <ScanLine size={32} />

          <strong>Nenhuma resposta disponível</strong>

          <p>Consulte os códigos de falha para obter os resultados.</p>
        </div>
      ) : codes.length === 0 ? (
        <div className="dashboard-empty">
          <ScanLine size={32} />

          <strong>Nenhum código retornado</strong>

          <p>
            As respostas válidas recebidas não contêm códigos nesta seleção.
          </p>
        </div>
      ) : (
        <div className="dashboard-fault-list">
          {codes.map((fault, index) => (
            <article
              key={`${fault.ecuId}-${fault.status}-${fault.code}-${index}`}
              className="dashboard-fault-card"
            >
              <div className="dashboard-fault-header">
                <AlertTriangle size={20} />

                <strong>{fault.code}</strong>

                <span className={`dashboard-fault-status ${fault.status}`}>
                  {DTC_STATUS_LABELS[fault.status]}
                </span>
              </div>

              <p>{fault.description ?? "Descrição ainda não cadastrada."}</p>

              <footer>
                <span>ECU {fault.ecuId}</span>

                <span>{DTC_CATEGORY_LABELS[fault.category]}</span>
              </footer>
            </article>
          ))}
        </div>
      )}

      <footer className="dashboard-card-footer">
        Última consulta: {formatTimestamp(timestamp)}
      </footer>

      <p className="dashboard-muted">
        Esta consulta apresenta códigos OBD-II retornados pelas centrais que
        responderam. Não representa uma varredura de todos os módulos do
        veículo.
      </p>
    </section>
  );
}
