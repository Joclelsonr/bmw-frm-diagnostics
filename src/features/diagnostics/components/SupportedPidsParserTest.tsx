import { useState } from "react";

import { Cpu, CheckCircle2 } from "lucide-react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { OBD_PID_LIST } from "../constants/obd-pids";

import { SUPPORTED_PID_RANGES } from "../constants/supported-pids";

import { parseCanResponse } from "../parsers/can.parser";
import { parseIsoTpFrames } from "../parsers/iso-tp.parser";

import { parseSupportedPidMessages } from "../parsers/supported-pids.parser";

import type {
  SupportedPidReading,
  SupportedPidRange,
} from "../types/supported-pids.types";

function toHex(value: number): string {
  return value.toString(16).toUpperCase().padStart(2, "0");
}

export function SupportedPidsParserTest() {
  const { isConnected, sendCommand } = useObdConnection();

  const [readings, setReadings] = useState<SupportedPidReading[]>([]);

  const [errors, setErrors] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(false);

  const [executedCommands, setExecutedCommands] = useState<string[]>([]);

  async function readRange(
    range: SupportedPidRange,
  ): Promise<SupportedPidReading[]> {
    const response = await sendCommand(range.command);

    setExecutedCommands((previous) => [...previous, range.command]);

    const canResult = parseCanResponse(response);

    const isoTpResult = parseIsoTpFrames(canResult.frames);

    const result = parseSupportedPidMessages(
      isoTpResult.messages,
      range.basePid,
    );

    const parseErrors = [
      ...canResult.errors.map((error) => error.message),
      ...isoTpResult.errors.map((error) => error.message),
      ...result.errors.map((error) => error.message),
    ];

    if (result.readings.length === 0) {
      parseErrors.push(
        canResult.messages.join(", ") || "Nenhuma resposta válida.",
      );
    }

    setErrors((previous) => [
      ...previous,
      ...parseErrors.map((error) => `${range.command}: ${error}`),
    ]);

    return result.readings;
  }

  async function execute(
    automatic: boolean,
    selectedRange?: SupportedPidRange,
  ) {
    setIsLoading(true);
    setReadings([]);
    setErrors([]);
    setExecutedCommands([]);

    try {
      const ranges = automatic
        ? SUPPORTED_PID_RANGES
        : selectedRange
          ? [selectedRange]
          : [];

      let expectedEcus: Set<string> | null = null;

      for (const range of ranges) {
        const result = await readRange(range);

        const currentExpectedEcus = expectedEcus;

        const validReadings: SupportedPidReading[] = currentExpectedEcus
          ? result.filter((reading) => currentExpectedEcus.has(reading.ecuId))
          : result;

        setReadings((previous) => [...previous, ...validReadings]);

        if (!automatic) {
          break;
        }

        expectedEcus = new Set<string>(
          validReadings
            .filter((reading) => reading.hasNextRange)
            .map((reading) => reading.ecuId),
        );

        if (expectedEcus.size === 0) {
          break;
        }
      }
    } catch (error) {
      setErrors((previous) => [
        ...previous,
        error instanceof Error
          ? error.message
          : "Falha ao consultar PIDs suportados.",
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  const ecuIds = [...new Set(readings.map((reading) => reading.ecuId))];

  return (
    <section className="can-parser-test">
      <h3>PIDs suportados</h3>

      <div className="can-parser-actions">
        <button
          type="button"
          className="elm-mode-button"
          disabled={!isConnected || isLoading}
          onClick={() => void execute(true)}
        >
          Descobrir PIDs automaticamente
        </button>

        {SUPPORTED_PID_RANGES.slice(0, 3).map((range) => (
          <button
            key={range.command}
            type="button"
            className="elm-mode-button"
            disabled={!isConnected || isLoading}
            onClick={() => void execute(false, range)}
          >
            {range.command}
          </button>
        ))}
      </div>

      {isLoading && <p>Descobrindo parâmetros disponíveis...</p>}

      {executedCommands.length > 0 && (
        <p className="supported-pids-commands">
          Comandos executados: {executedCommands.join(" → ")}
        </p>
      )}

      {ecuIds.map((ecuId) => {
        const ecuReadings = readings.filter(
          (reading) => reading.ecuId === ecuId,
        );

        const supportedPids = new Set(
          ecuReadings.flatMap((reading) => reading.supportedPids),
        );

        const availableDefinitions = OBD_PID_LIST.filter((definition) =>
          supportedPids.has(definition.pid),
        );

        return (
          <article key={ecuId} className="supported-pids-card">
            <div className="supported-pids-header">
              <Cpu size={22} />

              <strong>ECU {ecuId}</strong>

              <small>{supportedPids.size} PIDs anunciados</small>
            </div>

            {ecuReadings.map((reading) => (
              <div key={reading.basePid} className="supported-pids-range">
                <h4>
                  Intervalo {toHex(reading.startPid)}
                  {" - "}
                  {toHex(reading.endPid)}
                </h4>

                <div className="supported-pids-grid">
                  {Array.from({ length: 32 }, (_, index) => {
                    const pid = reading.startPid + index;

                    const isSupported = reading.supportedPids.includes(pid);

                    return (
                      <span
                        key={pid}
                        title={isSupported ? "Suportado" : "Não anunciado"}
                        className={
                          isSupported ? "supported-pid active" : "supported-pid"
                        }
                      >
                        {toHex(pid)}
                      </span>
                    );
                  })}
                </div>

                <small>
                  {reading.hasNextRange
                    ? "Próximo intervalo disponível"
                    : "Último intervalo anunciado"}
                </small>
              </div>
            ))}

            <div className="supported-pids-sensors">
              <h4>Sensores implementados e anunciados</h4>

              {availableDefinitions.length === 0 && (
                <p>Nenhum sensor correspondente.</p>
              )}

              {availableDefinitions.map((definition) => (
                <div key={definition.key}>
                  <CheckCircle2 size={16} />

                  <span>{definition.name}</span>

                  <small>{definition.command}</small>
                </div>
              ))}
            </div>
          </article>
        );
      })}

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
