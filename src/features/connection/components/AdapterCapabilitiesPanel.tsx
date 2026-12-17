import {
  Trash2,
  XCircle,
  ScanLine,
  Bluetooth,
  CircleHelp,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

import {
  ADAPTER_CAPABILITIES,
  ADAPTER_CAPABILITY_LIST,
  ADAPTER_CAPABILITY_STATUS_LABELS,
} from "../constants/adapter-capabilities";

import { useObdConnection } from "../hooks/useObdConnection";

import type { useAdapterCapabilities } from "../hooks/useAdapterCapabilities";

interface AdapterCapabilitiesPanelProps {
  capabilities: ReturnType<typeof useAdapterCapabilities>;
}

export function AdapterCapabilitiesPanel({
  capabilities,
}: AdapterCapabilitiesPanelProps) {
  const { device, elm327Info, isConnected, activeOperation } = useObdConnection();

  const {
    report,
    results,
    error,

    isRunning,
    canInvestigate,

    supportedCount,
    unsupportedCount,
    unknownCount,
    errorCount,

    investigate,
    clearReport,
  } = capabilities;

  const summary = [
    {
      label: "Consultas realizadas",
      value: results.length,
      status: "default",
    },
    {
      label: "Suportadas",
      value: supportedCount,
      status: "supported",
    },
    {
      label: "Não suportadas",
      value: unsupportedCount,
      status: "unsupported",
    },
    {
      label: "Inconclusivas",
      value: unknownCount,
      status: "unknown",
    },
    {
      label: "Erros",
      value: errorCount,
      status: "error",
    },
  ];

  return (
    <section className="adapter-capabilities">
      <div className="adapter-panel">
        <div className="adapter-panel-header">
          <div className="adapter-panel-heading">
            <Bluetooth size={22} />

            <div>
              <h3>
                {elm327Info?.version ?? device?.name ?? "Adaptador OBD-II"}
              </h3>

              <p>Capacidades de comunicação</p>
            </div>
          </div>

          <span
            className={`adapter-connection-status ${
              isConnected ? "connected" : ""
            }`}
          >
            {isConnected ? "Conectado" : "Desconectado"}
          </span>
        </div>

        <div className="adapter-summary-grid">
          {summary.map((item) => (
            <div key={item.label} className="adapter-summary-card">
              <strong className={`adapter-value-${item.status}`}>
                {item.value}
              </strong>

              <span>{item.label}</span>
            </div>
          ))}
        </div>

        <div className="adapter-actions">
          <button
            type="button"
            className="dashboard-button primary"
            disabled={!canInvestigate || isRunning}
            onClick={() => void investigate()}
          >
            {isRunning ? (
              <LoaderCircle size={18} className="dashboard-spin" />
            ) : (
              <ScanLine size={18} />
            )}

            {isRunning ? "Investigando adaptador..." : "Investigar capacidades"}
          </button>

          <button
            type="button"
            className="dashboard-button"
            disabled={isRunning || (!report && !error)}
            onClick={clearReport}
          >
            <Trash2 size={17} />
            Limpar resultados
          </button>
        </div>

        {!isConnected && (
          <p className="adapter-muted">
            Conecte o adaptador pela tela de visão geral para iniciar a
            investigação.
          </p>
        )}

        {isConnected && !canInvestigate && !isRunning && (
          <p className="adapter-muted">
            Finalize as outras operações antes de investigar o adaptador.
            {activeOperation && ` Operação ativa: ${activeOperation.type}.`}
          </p>
        )}
      </div>

      <div className="adapter-panel">
        <div className="adapter-panel-header">
          <h3>Resultados da investigação</h3>

          <span className="adapter-muted">
            {results.length}/{ADAPTER_CAPABILITY_LIST.length}
          </span>
        </div>

        {isRunning ? (
          <div className="adapter-empty">
            <LoaderCircle size={32} className="dashboard-spin" />

            <strong>Investigando capacidades</strong>

            <p>Aguarde a conclusão das consultas.</p>
          </div>
        ) : results.length === 0 ? (
          <div className="adapter-empty">
            <ScanLine size={32} />

            <strong>Nenhuma investigação realizada</strong>

            <p>
              Execute uma investigação para verificar os recursos do adaptador.
            </p>
          </div>
        ) : (
          <div className="adapter-results">
            {results.map((result) => {
              const definition = ADAPTER_CAPABILITIES[result.id];

              const StatusIcon =
                result.status === "supported"
                  ? CheckCircle2
                  : result.status === "unsupported"
                    ? XCircle
                    : result.status === "error"
                      ? AlertCircle
                      : CircleHelp;

              return (
                <article key={result.id} className="adapter-result">
                  <div className="adapter-result-header">
                    <code className="adapter-command">{result.command}</code>

                    <div className="adapter-result-title">
                      <strong>{definition.name}</strong>

                      <span>{definition.description}</span>
                    </div>

                    <span className={`adapter-status ${result.status}`}>
                      <StatusIcon size={15} />

                      {ADAPTER_CAPABILITY_STATUS_LABELS[result.status]}
                    </span>
                  </div>

                  <pre className="adapter-response">
                    {result.response ?? "Nenhuma resposta recebida"}
                  </pre>

                  {result.error && (
                    <p className="adapter-result-error">{result.error}</p>
                  )}

                  <div className="adapter-result-footer">
                    <span>{result.durationMs} ms</span>

                    <span>
                      {new Date(result.checkedAt).toLocaleTimeString("pt-BR")}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {report && (
          <div className="adapter-report-footer">
            <span>
              {report.completed
                ? "Investigação concluída"
                : "Investigação interrompida"}
            </span>

            <span>
              Duração:{" "}
              {((report.finishedAt - report.startedAt) / 1000).toFixed(2)}s
            </span>
          </div>
        )}

        {error && <p className="adapter-result-error">{error}</p>}
      </div>
    </section>
  );
}
