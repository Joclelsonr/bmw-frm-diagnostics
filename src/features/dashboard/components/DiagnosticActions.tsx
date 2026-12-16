import {
  Cpu,
  Trash2,
  Activity,
  CarFront,
  ScanLine,
  LoaderCircle,
} from "lucide-react";

// import { DIAGNOSTIC_OPERATION_LABELS } from "../constants/dashboard.constants";

import type { DiagnosticOperation } from "../../diagnostics/types/vehicle-diagnostics.types";

interface DiagnosticActionsProps {
  canDiagnose: boolean;
  isLoading: boolean;
  isMonitoring: boolean;
  activeOperation: DiagnosticOperation | null;

  onFullScan: () => Promise<void>;
  onReadVin: () => Promise<void>;
  onReadSensors: () => Promise<void>;
  onScanFaults: () => Promise<void>;
  onDiscoverPids: () => Promise<void>;
  onClear: () => void;
}

export function DiagnosticActions({
  canDiagnose,
  isLoading,
  isMonitoring,
  activeOperation,

  onFullScan,
  onReadVin,
  onReadSensors,
  onScanFaults,
  onDiscoverPids,
  onClear,
}: DiagnosticActionsProps) {
  const isBusy = isLoading || isMonitoring;
  const isDisabled = !canDiagnose || isBusy;
  const isFullScanRunning = isLoading && activeOperation === "full-scan";

  const actions = [
    {
      label: "Identificar veículo",
      icon: CarFront,
      execute: onReadVin,
    },
    {
      label: "Consultar sensores",
      icon: Activity,
      execute: onReadSensors,
    },
    {
      label: "Consultar falhas",
      icon: ScanLine,
      execute: onScanFaults,
    },
    {
      label: "Descobrir PIDs",
      icon: Cpu,
      execute: onDiscoverPids,
    },
  ];

  return (
    <section className="dashboard-card">
      <div className="dashboard-card-header">
        <ScanLine size={20} />

        <h2>Diagnóstico OBD-II</h2>
      </div>

      <button
        type="button"
        disabled={isDisabled}
        className="dashboard-button primary full-width"
        onClick={() => void onFullScan()}
      >
        {isFullScanRunning ? (
          <LoaderCircle size={18} className="dashboard-spin" />
        ) : (
          <ScanLine size={18} />
        )}

        {isFullScanRunning
          ? "Executando diagnóstico..."
          : "Executar diagnóstico OBD-II"}
      </button>

      <div className="dashboard-diagnostic-grid">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.label}
              type="button"
              className="dashboard-button secondary"
              disabled={isDisabled}
              onClick={() => void action.execute()}
            >
              <Icon size={18} />

              {action.label}
            </button>
          );
        })}
      </div>

      {!canDiagnose && (
        <p className="dashboard-muted">
          Conecte o adaptador e estabeleça comunicação com o veículo para
          iniciar.
        </p>
      )}

      <button
        type="button"
        className="dashboard-button ghost"
        disabled={isBusy}
        onClick={onClear}
      >
        <Trash2 size={16} />
        Limpar resultados da tela
      </button>
    </section>
  );
}
