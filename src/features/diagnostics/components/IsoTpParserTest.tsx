import { useState } from "react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { parseCanResponse } from "../parsers/can.parser";
import { parseIsoTpFrames } from "../parsers/iso-tp.parser";

import type { CanParseResult } from "../types/can.types";
import type { IsoTpParseResult } from "../types/iso-tp.types";

const TEST_COMMANDS = [
  { command: "0100", label: "PIDs suportados" },
  { command: "010C", label: "RPM" },
  { command: "010D", label: "Velocidade" },
  { command: "0105", label: "Temperatura" },
  { command: "0142", label: "Tensão ECU" },
  { command: "0902", label: "VIN" },
  { command: "03", label: "DTC" },
];

export function IsoTpParserTest() {
  const { isConnected, sendCommand } = useObdConnection();

  const [rawResponse, setRawResponse] = useState("");

  const [canResult, setCanResult] = useState<CanParseResult | null>(null);

  const [isoTpResult, setIsoTpResult] = useState<IsoTpParseResult | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  async function execute(command: string) {
    setIsLoading(true);
    setError(null);
    setRawResponse("");
    setCanResult(null);
    setIsoTpResult(null);

    try {
      const response = await sendCommand(command);

      setRawResponse(response);

      const parsedCan = parseCanResponse(response);

      setCanResult(parsedCan);

      const parsedIsoTp = parseIsoTpFrames(parsedCan.frames);

      setIsoTpResult(parsedIsoTp);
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
      <h3>ISO-TP Parser</h3>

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

      {canResult && (
        <div className="can-parser-output">
          <h4>CAN Parser</h4>

          <pre>{JSON.stringify(canResult, null, 2)}</pre>
        </div>
      )}

      {isoTpResult && (
        <div className="can-parser-output">
          <h4>ISO-TP Parser</h4>

          <pre>{JSON.stringify(isoTpResult, null, 2)}</pre>
        </div>
      )}

      {isoTpResult?.messages.map((message, index) => (
        <div key={`${message.ecuId}-${index}`} className="can-parser-output">
          <h4>ECU {message.ecuId} — Payload hexadecimal</h4>

          <pre>
            {message.payload
              .map((byte) => byte.toString(16).toUpperCase().padStart(2, "0"))
              .join(" ")}
          </pre>
        </div>
      ))}
    </section>
  );
}
