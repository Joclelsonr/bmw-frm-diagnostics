import { useState } from "react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { parseCanResponse } from "../parsers/can.parser";

import type { CanParseResult } from "../types/can.types";

const TEST_COMMANDS = [
  { command: "0100", label: "PIDs suportados" },
  { command: "010C", label: "RPM" },
  { command: "010D", label: "Velocidade" },
  { command: "0105", label: "Temperatura" },
  { command: "0142", label: "Tensão ECU" },
  { command: "0902", label: "VIN" },
  { command: "03", label: "DTC" },
];

export function CanParserTest() {
  const { isConnected, sendCommand } = useObdConnection();

  const [rawResponse, setRawResponse] = useState("");

  const [result, setResult] = useState<CanParseResult | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  async function execute(command: string) {
    setIsLoading(true);
    setError(null);
    setResult(null);
    setRawResponse("");

    try {
      const response = await sendCommand(command);

      setRawResponse(response);

      const parsed = parseCanResponse(response);

      setResult(parsed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Falha ao executar comando.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="can-parser-test">
      <h3>CAN Parser</h3>

      <div className="can-parser-actions">
        {TEST_COMMANDS.map(({ command, label }) => (
          <button
            key={command}
            type="button"
            className="elm-mode-button"
            disabled={!isConnected || isLoading}
            onClick={() => void execute(command)}
          >
            {label} ({command})
          </button>
        ))}
      </div>

      {isLoading && <p>Processando comando...</p>}

      {error && <p className="can-parser-error">{error}</p>}

      {rawResponse && (
        <div className="can-parser-output">
          <h4>Resposta original</h4>

          <pre>{rawResponse.replace(/\r\n?/g, "\n")}</pre>
        </div>
      )}

      {result && (
        <div className="can-parser-output">
          <h4>Resultado interpretado</h4>

          <pre>{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}
    </section>
  );
}
