import { useState } from "react";

import { AlertTriangle, CheckCircle2, ScanLine } from "lucide-react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { DTC_COMMANDS, DTC_STATUS_LABELS } from "../constants/obd-dtcs";

import { parseCanResponse } from "../parsers/can.parser";
import { parseIsoTpFrames } from "../parsers/iso-tp.parser";
import { parseDtcMessages } from "../parsers/dtc.parser";

import type { DtcStatus, DtcModuleReading } from "../types/dtc.types";

const DTC_STATUSES: DtcStatus[] = ["stored", "pending", "permanent"];

export function DtcParserTest() {
  const { mode, isConnected, sendCommand } = useObdConnection();

  const [modules, setModules] = useState<DtcModuleReading[]>([]);

  const [errors, setErrors] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(false);

  const [rawResponses, setRawResponses] = useState<string[]>([]);

  const totalCodes = modules.reduce((total, module) => total + module.count, 0);

  async function readDtcs(statuses: DtcStatus[]) {
    setIsLoading(true);
    setModules([]);
    setErrors([]);
    setRawResponses([]);

    try {
      for (const status of statuses) {
        const command = DTC_COMMANDS[status];

        const response = await sendCommand(command);

        setRawResponses((previous) => [
          ...previous,
          `[${command}]\n${response}`,
        ]);

        const canResult = parseCanResponse(response);

        const isoTpResult = parseIsoTpFrames(canResult.frames);

        const dtcResult = parseDtcMessages(isoTpResult.messages, status);

        const parseErrors = [
          ...canResult.errors.map((error) => error.message),
          ...isoTpResult.errors.map((error) => error.message),
          ...dtcResult.errors.map((error) => error.message),
        ];

        if (dtcResult.modules.length === 0) {
          parseErrors.push(
            canResult.messages.join(", ") || "Nenhuma resposta DTC válida.",
          );
        }

        setErrors((previous) => [
          ...previous,
          ...parseErrors.map((error) => `${command}: ${error}`),
        ]);

        setModules((previous) => [...previous, ...dtcResult.modules]);
      }
    } catch (error) {
      setErrors((previous) => [
        ...previous,
        error instanceof Error
          ? error.message
          : "Falha ao consultar códigos DTC.",
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="can-parser-test">
      <h3>
        <ScanLine size={20} /> DTC Parser
      </h3>

      {mode === "mock" && (
        <p className="dtc-simulation-notice">
          Modo simulador — falhas fictícias.
        </p>
      )}

      <div className="can-parser-actions">
        <button
          type="button"
          className="elm-mode-button"
          disabled={!isConnected || isLoading}
          onClick={() => void readDtcs(DTC_STATUSES)}
        >
          Consultar todas as falhas
        </button>

        {DTC_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            className="elm-mode-button"
            disabled={!isConnected || isLoading}
            onClick={() => void readDtcs([status])}
          >
            {DTC_STATUS_LABELS[status]} ({DTC_COMMANDS[status]})
          </button>
        ))}
      </div>

      {isLoading && <p>Consultando códigos de falha...</p>}

      {modules.length > 0 && (
        <div className="dtc-summary">
          <strong>{totalCodes}</strong>
          <span>Códigos retornados</span>
        </div>
      )}

      <div className="dtc-modules">
        {modules.map((module) => (
          <article
            key={`${module.ecuId}-${module.status}`}
            className="dtc-module-card"
          >
            <div className="dtc-module-header">
              <strong>ECU {module.ecuId}</strong>

              <small>{DTC_STATUS_LABELS[module.status]}</small>
            </div>

            {module.count === 0 ? (
              <div className="dtc-no-faults">
                <CheckCircle2 size={18} />
                Nenhum código retornado
              </div>
            ) : (
              module.codes.map((dtc, index) => (
                <div key={`${dtc.code}-${index}`} className="dtc-code-card">
                  <AlertTriangle size={20} />

                  <div>
                    <strong>{dtc.code}</strong>

                    <p>{dtc.description ?? "Descrição não cadastrada."}</p>

                    <small>{dtc.category}</small>
                  </div>
                </div>
              ))
            )}
          </article>
        ))}
      </div>

      {errors.map((error, index) => (
        <p key={index} className="can-parser-error">
          {error}
        </p>
      ))}

      {rawResponses.length > 0 && (
        <div className="can-parser-output">
          <h4>Respostas originais</h4>

          <pre>{rawResponses.join("\n\n").replace(/\r\n?/g, "\n")}</pre>
        </div>
      )}

      {modules.length > 0 && (
        <div className="can-parser-output">
          <h4>Resultado JSON</h4>

          <pre>{JSON.stringify(modules, null, 2)}</pre>
        </div>
      )}
    </section>
  );
}
