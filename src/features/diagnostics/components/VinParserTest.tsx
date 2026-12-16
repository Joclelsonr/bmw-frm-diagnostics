import { useState } from "react";

import { CarFront, Copy } from "lucide-react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { parseCanResponse } from "../parsers/can.parser";
import { parseIsoTpFrames } from "../parsers/iso-tp.parser";
import { parseVinMessages } from "../parsers/vin.parser";

import type { VinReading } from "../types/vin.types";

export function VinParserTest() {
  const { isConnected, sendCommand } = useObdConnection();

  const [readings, setReadings] = useState<VinReading[]>([]);
  const [rawResponse, setRawResponse] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedVin, setCopiedVin] = useState<string | null>(null);

  async function readVin() {
    setIsLoading(true);
    setReadings([]);
    setErrors([]);
    setRawResponse("");
    setCopiedVin(null);

    try {
      const response = await sendCommand("0902");

      setRawResponse(response);

      const canResult = parseCanResponse(response);

      const isoTpResult = parseIsoTpFrames(canResult.frames);

      const vinResult = parseVinMessages(isoTpResult.messages);

      const parseErrors = [
        ...canResult.errors.map((error) => error.message),
        ...isoTpResult.errors.map((error) => error.message),
        ...vinResult.errors.map((error) => error.message),
      ];

      if (vinResult.readings.length === 0) {
        parseErrors.push(
          canResult.messages.join(", ") || "Nenhum VIN válido recebido.",
        );
      }

      setErrors(parseErrors);

      setReadings(vinResult.readings);
    } catch (error) {
      setErrors([
        error instanceof Error ? error.message : "Falha ao consultar VIN.",
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  async function copyVin(vin: string) {
    try {
      await navigator.clipboard.writeText(vin);

      setCopiedVin(vin);
    } catch {
      setErrors((previous) => [...previous, "Não foi possível copiar o VIN."]);
    }
  }

  return (
    <section className="can-parser-test">
      <h3>VIN Parser</h3>

      <div className="can-parser-actions">
        <button
          type="button"
          className="elm-mode-button"
          disabled={!isConnected || isLoading}
          onClick={() => void readVin()}
        >
          {isLoading ? "Consultando VIN..." : "Consultar VIN (0902)"}
        </button>
      </div>

      {readings.map((reading, index) => (
        <article key={`${reading.ecuId}-${index}`} className="vin-reading-card">
          <div className="vin-reading-header">
            <CarFront size={24} />

            <div>
              <h4>Identificação do veículo</h4>

              <small>ECU {reading.ecuId}</small>
            </div>
          </div>

          <div className="vin-reading-number">
            <strong>{reading.vin}</strong>

            <button
              type="button"
              className="elm-mode-button"
              onClick={() => void copyVin(reading.vin)}
            >
              <Copy size={16} />

              {copiedVin === reading.vin ? "Copiado" : "Copiar"}
            </button>
          </div>

          <div className="vin-sections">
            <div>
              <small>WMI</small>
              <strong>{reading.wmi}</strong>
            </div>

            <div>
              <small>VDS</small>
              <strong>{reading.vds}</strong>
            </div>

            <div>
              <small>VIS</small>
              <strong>{reading.vis}</strong>
            </div>
          </div>
        </article>
      ))}

      {errors.map((error, index) => (
        <p key={index} className="can-parser-error">
          {error}
        </p>
      ))}

      {rawResponse && (
        <div className="can-parser-output">
          <h4>Resposta original</h4>

          <pre>{rawResponse.replace(/\r\n?/g, "\n")}</pre>
        </div>
      )}

      {readings.length > 0 && (
        <div className="can-parser-output">
          <h4>Resultado JSON</h4>

          <pre>{JSON.stringify(readings, null, 2)}</pre>
        </div>
      )}
    </section>
  );
}
