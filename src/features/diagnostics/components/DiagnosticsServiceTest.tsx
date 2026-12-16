import { useState } from "react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { ObdDiagnosticsService } from "../services/ObdDiagnosticsService";

import type { DiagnosticError } from "../types/diagnostics.types";

interface TestResult {
  success: boolean;
  data: unknown[];
  errors: DiagnosticError[];
}

interface DiagnosticTest {
  label: string;
  execute: (service: ObdDiagnosticsService) => Promise<TestResult>;
}

const DIAGNOSTIC_TESTS: DiagnosticTest[] = [
  {
    label: "Consultar VIN",
    execute: (service) => service.readVin(),
  },
  {
    label: "Consultar RPM",
    execute: (service) => service.readPid("engineRpm"),
  },
  {
    label: "Consultar temperatura",
    execute: (service) => service.readPid("coolantTemperature"),
  },
  {
    label: "Consultar tensão",
    execute: (service) => service.readPid("controlModuleVoltage"),
  },
  {
    label: "Consultar todos os sensores",
    execute: (service) => service.readAllPids(),
  },
  {
    label: "Falhas armazenadas",
    execute: (service) => service.readDtcs("stored"),
  },
  {
    label: "Falhas pendentes",
    execute: (service) => service.readDtcs("pending"),
  },
  {
    label: "Falhas permanentes",
    execute: (service) => service.readDtcs("permanent"),
  },
  {
    label: "Consultar todas as falhas",
    execute: (service) => service.readAllDtcs(),
  },
  {
    label: "Descobrir PIDs suportados",
    execute: (service) => service.discoverSupportedPids(),
  },
];

export function DiagnosticsServiceTest() {
  const { mode, isConnected, sendCommand } = useObdConnection();

  const [result, setResult] = useState<TestResult | null>(null);

  const [activeTest, setActiveTest] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);

  const [duration, setDuration] = useState<number | null>(null);

  const isLoading = activeTest !== null;

  async function execute(test: DiagnosticTest) {
    setActiveTest(test.label);
    setResult(null);
    setError(null);
    setDuration(null);

    const startedAt = performance.now();

    const diagnostics = new ObdDiagnosticsService(sendCommand);

    try {
      const response = await test.execute(diagnostics);

      setResult(response);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Falha ao executar diagnóstico.",
      );
    } finally {
      setDuration(Math.round(performance.now() - startedAt));

      setActiveTest(null);
    }
  }

  return (
    <section className="can-parser-test">
      <h3>ObdDiagnosticsService</h3>

      {mode === "mock" && (
        <p className="dtc-simulation-notice">
          Modo simulador — dados de teste.
        </p>
      )}

      <div className="can-parser-actions">
        {DIAGNOSTIC_TESTS.map((test) => (
          <button
            key={test.label}
            type="button"
            className="elm-mode-button"
            disabled={!isConnected || isLoading}
            onClick={() => void execute(test)}
          >
            {activeTest === test.label ? "Consultando..." : test.label}
          </button>
        ))}
      </div>

      {error && <p className="can-parser-error">{error}</p>}

      {result && (
        <>
          <div className="diagnostics-summary">
            <div>
              <small>Status</small>

              <strong
                className={
                  result.success ? "diagnostics-success" : "diagnostics-failure"
                }
              >
                {result.success ? "Sucesso" : "Consulta com falhas"}
              </strong>
            </div>

            <div>
              <small>Resultados</small>

              <strong>{result.data.length}</strong>
            </div>

            <div>
              <small>Erros</small>

              <strong>{result.errors.length}</strong>
            </div>

            <div>
              <small>Duração</small>

              <strong>{duration ?? 0} ms</strong>
            </div>
          </div>

          {result.errors.map((error, index) => (
            <div key={index} className="diagnostics-error-card">
              <strong>
                [{error.stage}] {error.command}
              </strong>

              {error.ecuId && <small>ECU {error.ecuId}</small>}

              <p>{error.message}</p>
            </div>
          ))}

          <div className="can-parser-output">
            <h4>Resultado completo</h4>

            <pre>{JSON.stringify(result, null, 2)}</pre>
          </div>
        </>
      )}
    </section>
  );
}
