import { Activity, CarFront, Cpu, ScanLine } from "lucide-react";

import { useVehicleDiagnostics } from "../hooks/useVehicleDiagnostics";

import type { DiagnosticOperation } from "../types/vehicle-diagnostics.types";

const OPERATION_LABELS: Record<DiagnosticOperation, string> = {
  vin: "Consultando VIN...",
  sensors: "Consultando sensores...",
  faults: "Consultando falhas...",
  "supported-pids": "Descobrindo PIDs...",
  "full-scan": "Executando diagnóstico...",
  "live-sensors": "Monitorando sensores...",
};

function formatTimestamp(timestamp: number | null): string {
  if (timestamp === null) {
    return "Não consultado";
  }

  return new Date(timestamp).toLocaleTimeString("pt-BR");
}

export function VehicleDiagnosticsTest() {
  const {
    mode,
    canDiagnose,
    isLoading,
    activeOperation,

    vin,
    readings,
    dtcs,
    supportedPids,

    timestamps,
    errors,

    faultCount,
    ecuIds,

    readVin,
    readSensors,
    scanFaults,
    discoverSupportedPids,
    runFullScan,

    clearErrors,
    clearDiagnostics,
  } = useVehicleDiagnostics();

  const disabled = !canDiagnose || isLoading;

  return (
    <section className="can-parser-test">
      <h3>Vehicle Diagnostics</h3>

      {mode === "mock" && (
        <p className="dtc-simulation-notice">
          Modo simulador — dados fictícios.
        </p>
      )}

      <div className="can-parser-actions">
        <button
          type="button"
          className="elm-mode-button"
          disabled={disabled}
          onClick={() => void runFullScan()}
        >
          Diagnóstico completo
        </button>

        <button
          type="button"
          className="elm-mode-button"
          disabled={disabled}
          onClick={() => void readVin()}
        >
          Consultar VIN
        </button>

        <button
          type="button"
          className="elm-mode-button"
          disabled={disabled}
          onClick={() => void readSensors()}
        >
          Consultar sensores
        </button>

        <button
          type="button"
          className="elm-mode-button"
          disabled={disabled}
          onClick={() => void readSensors(["engineRpm", "vehicleSpeed"])}
        >
          RPM e velocidade
        </button>

        <button
          type="button"
          className="elm-mode-button"
          disabled={disabled}
          onClick={() => void scanFaults()}
        >
          Consultar falhas
        </button>

        <button
          type="button"
          className="elm-mode-button"
          disabled={disabled}
          onClick={() => void discoverSupportedPids()}
        >
          Descobrir PIDs
        </button>

        <button
          type="button"
          className="elm-mode-button"
          disabled={isLoading}
          onClick={clearDiagnostics}
        >
          Limpar diagnóstico
        </button>
      </div>

      {!canDiagnose && (
        <p className="can-parser-error">
          Aguardando comunicação com o veículo.
        </p>
      )}

      {activeOperation && (
        <p className="vehicle-diagnostics-loading">
          {OPERATION_LABELS[activeOperation]}
        </p>
      )}

      <div className="diagnostics-summary">
        <div>
          <small>ECUs identificadas</small>
          <strong>{ecuIds.length}</strong>
        </div>

        <div>
          <small>Leituras de sensores</small>
          <strong>{readings.length}</strong>
        </div>

        <div>
          <small>Códigos de falha</small>
          <strong>{faultCount}</strong>
        </div>

        <div>
          <small>Intervalos de PIDs</small>
          <strong>{supportedPids.length}</strong>
        </div>
      </div>

      <article className="vehicle-diagnostics-card">
        <div className="vehicle-diagnostics-header">
          <CarFront size={20} />

          <strong>Identificação do veículo</strong>

          <small>{formatTimestamp(timestamps.vin)}</small>
        </div>

        {vin.length === 0 && <p>Nenhum VIN disponível.</p>}

        {vin.map((reading, index) => (
          <div key={`${reading.ecuId}-${index}`} className="vehicle-vin-value">
            <strong>{reading.vin}</strong>

            <small>ECU {reading.ecuId}</small>
          </div>
        ))}
      </article>

      <article className="vehicle-diagnostics-card">
        <div className="vehicle-diagnostics-header">
          <Activity size={20} />

          <strong>Sensores</strong>

          <small>{formatTimestamp(timestamps.sensors)}</small>
        </div>

        {readings.length === 0 && <p>Nenhuma leitura disponível.</p>}

        <div className="pid-readings-grid">
          {readings.map((reading, index) => (
            <div
              key={`${reading.ecuId}-${reading.pid}-${index}`}
              className="pid-reading-card"
            >
              <div className="pid-reading-header">
                <strong>{reading.name}</strong>

                <small>{reading.ecuId}</small>
              </div>

              <div className="pid-reading-value">
                {Number(reading.value.toFixed(2))} <small>{reading.unit}</small>
              </div>
            </div>
          ))}
        </div>
      </article>

      <article className="vehicle-diagnostics-card">
        <div className="vehicle-diagnostics-header">
          <ScanLine size={20} />

          <strong>Códigos de falha</strong>

          <small>{formatTimestamp(timestamps.faults)}</small>
        </div>

        {dtcs.length === 0 && <p>Nenhuma resposta DTC disponível.</p>}

        {dtcs.map((module, index) => (
          <div
            key={`${module.ecuId}-${module.status}-${index}`}
            className="vehicle-diagnostics-row"
          >
            <span>
              ECU {module.ecuId} — {module.status}
            </span>

            <strong>{module.count} códigos</strong>
          </div>
        ))}
      </article>

      <article className="vehicle-diagnostics-card">
        <div className="vehicle-diagnostics-header">
          <Cpu size={20} />

          <strong>ECUs identificadas</strong>

          <small>{formatTimestamp(timestamps.supportedPids)}</small>
        </div>

        {ecuIds.length === 0 && <p>Nenhuma ECU identificada.</p>}

        {ecuIds.map((ecuId) => {
          const ranges = supportedPids.filter(
            (reading) => reading.ecuId === ecuId,
          );

          const pids = new Set(
            ranges.flatMap((reading) => reading.supportedPids),
          );

          return (
            <div key={ecuId} className="vehicle-diagnostics-row">
              <strong>ECU {ecuId}</strong>

              <span>{pids.size} PIDs anunciados</span>
            </div>
          );
        })}
      </article>

      {errors.length > 0 && (
        <article className="vehicle-diagnostics-card">
          <div className="vehicle-diagnostics-header">
            <strong>Erros de diagnóstico</strong>

            <button
              type="button"
              className="elm-mode-button"
              onClick={clearErrors}
            >
              Limpar erros
            </button>
          </div>

          {errors.map((error, index) => (
            <div key={index} className="diagnostics-error-card">
              <strong>
                [{error.stage}] {error.command}
              </strong>

              {error.ecuId && <small>ECU {error.ecuId}</small>}

              <p>{error.message}</p>
            </div>
          ))}
        </article>
      )}

      <div className="can-parser-output">
        <h4>Estado do diagnóstico</h4>

        <pre>
          {JSON.stringify(
            {
              vin,
              readings,
              dtcs,
              supportedPids,
              timestamps,
              errors,
              ecuIds,
              faultCount,
            },
            null,
            2,
          )}
        </pre>
      </div>
    </section>
  );
}
