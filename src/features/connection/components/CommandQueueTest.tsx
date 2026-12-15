import { useState } from "react";

import { useObdConnection } from "../hooks/useObdConnection";

const TEST_COMMANDS = [
  "ATI",
  "ATRV",
  "010C",
  "010D",
  "0105",
  "0142",
  "0902",
  "03",
];

export function CommandQueueTest() {
  const { mode, isConnected, sendCommand, simulateDisconnect } =
    useObdConnection();

  const [isTesting, setIsTesting] = useState(false);

  const [results, setResults] = useState<string[]>([]);

  async function runTest() {
    setIsTesting(true);
    setResults([]);

    const start = performance.now();

    try {
      await Promise.allSettled(
        TEST_COMMANDS.map(async (command) => {
          try {
            const response = await sendCommand(command);

            const elapsed = Math.round(performance.now() - start);

            setResults((previous) => [
              ...previous,
              `[${elapsed}ms] ${command}\n${response}`,
            ]);
          } catch (error) {
            const message =
              error instanceof Error ? error.message : "Erro desconhecido.";

            setResults((previous) => [
              ...previous,
              `${command}: ERRO - ${message}`,
            ]);
          }
        }),
      );
    } finally {
      setIsTesting(false);
    }
  }

  return (
    <section
      style={{
        padding: 20,
        background: "#111827",
        color: "#f1f5f9",
        borderRadius: 12,
        marginBottom: 20,
      }}
    >
      <h3>Teste da fila de comandos</h3>

      <button
        type="button"
        className="elm-mode-button"
        disabled={!isConnected || isTesting}
        onClick={() => void runTest()}
      >
        {isTesting
          ? "Executando comandos..."
          : "Executar 8 comandos simultâneos"}
      </button>

      {mode === "mock" && (
        <button
          type="button"
          className="elm-mode-button"
          disabled={!isConnected}
          onClick={simulateDisconnect}
          style={{
            marginLeft: 12,
            color: "#f87171",
            borderColor: "#ef4444",
          }}
        >
          Simular desconexão
        </button>
      )}

      <div
        style={{
          display: "grid",
          gap: 8,
          marginTop: 16,
        }}
      >
        {results.map((result, index) => (
          <pre
            key={index}
            style={{
              padding: 12,
              background: "#030712",
              color: "#4ade80",
              borderRadius: 6,
              whiteSpace: "pre-wrap",
            }}
          >
            {result}
          </pre>
        ))}
      </div>
    </section>
  );
}
