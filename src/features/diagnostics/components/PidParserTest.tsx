import { useState } from "react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { OBD_PID_LIST } from "../constants/obd-pids";

import { parseCanResponse } from "../parsers/can.parser";
import { parseIsoTpFrames } from "../parsers/iso-tp.parser";
import { parsePidMessages } from "../parsers/pid.parser";

import type { ObdPidDefinition, ObdPidReading } from "../types/pid.types";

export function PidParserTest() {
  const { isConnected, sendCommand } = useObdConnection();

  const [readings, setReadings] = useState<ObdPidReading[]>([]);

  const [errors, setErrors] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(false);

  async function readPid(
    definition: ObdPidDefinition,
  ): Promise<ObdPidReading[]> {
    const response = await sendCommand(definition.command);

    const canResult = parseCanResponse(response);

    const isoTpResult = parseIsoTpFrames(canResult.frames);

    const pidResult = parsePidMessages(isoTpResult.messages, definition.pid);

    const parseErrors = [
      ...canResult.errors.map((error) => error.message),
      ...isoTpResult.errors.map((error) => error.message),
      ...pidResult.errors.map((error) => error.message),
    ];

    if (parseErrors.length > 0) {
      setErrors((previous) => [
        ...previous,
        ...parseErrors.map((error) => `${definition.command}: ${error}`),
      ]);
    }

    if (pidResult.readings.length === 0) {
      throw new Error(
        canResult.messages.join(", ") || "Nenhuma leitura válida recebida.",
      );
    }

    return pidResult.readings;
  }

  async function execute(definitions: ObdPidDefinition[]) {
    setIsLoading(true);
    setErrors([]);
    setReadings([]);

    try {
      await Promise.allSettled(
        definitions.map(async (definition) => {
          try {
            const result = await readPid(definition);

            setReadings((previous) => [...previous, ...result]);
          } catch (error) {
            const message =
              error instanceof Error
                ? error.message
                : "Falha ao consultar PID.";

            setErrors((previous) => [
              ...previous,
              `${definition.command}: ${message}`,
            ]);
          }
        }),
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="can-parser-test">
      <h3>PID Parser</h3>

      <div className="can-parser-actions">
        <button
          type="button"
          className="elm-mode-button"
          disabled={!isConnected || isLoading}
          onClick={() => void execute(OBD_PID_LIST)}
        >
          Consultar todos os PIDs
        </button>

        {OBD_PID_LIST.map((definition) => (
          <button
            key={definition.key}
            type="button"
            className="elm-mode-button"
            disabled={!isConnected || isLoading}
            onClick={() => void execute([definition])}
          >
            {definition.name}
          </button>
        ))}
      </div>

      {isLoading && <p>Consultando parâmetros do veículo...</p>}

      <div className="pid-readings-grid">
        {readings.map((reading, index) => (
          <article
            key={`${reading.ecuId}-${reading.pid}-${index}`}
            className="pid-reading-card"
          >
            <div className="pid-reading-header">
              <span>{reading.name}</span>

              <small>ECU {reading.ecuId}</small>
            </div>

            <div className="pid-reading-value">
              <strong>
                {reading.value.toLocaleString("pt-BR", {
                  maximumFractionDigits: 3,
                })}
              </strong>

              <span>{reading.unit}</span>
            </div>

            <small>PID {reading.pid}</small>
          </article>
        ))}
      </div>

      {errors.map((error, index) => (
        <p key={index} className="can-parser-error">
          {error}
        </p>
      ))}

      {readings.length > 0 && (
        <div className="can-parser-output">
          <h4>Resultado JSON</h4>

          <pre>{JSON.stringify(readings, null, 2)}</pre>
        </div>
      )}
    </section>
  );
}
