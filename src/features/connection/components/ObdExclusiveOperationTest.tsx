import { useState } from "react";

import { useObdConnection } from "../hooks/useObdConnection";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function ObdExclusiveOperationTest() {
  const {
    isConnected,
    isOperationBusy,
    activeOperation,
    runExclusiveOperation,
    sendCommand,
  } = useObdConnection();

  const [logs, setLogs] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  function log(message: string): void {
    setLogs((previous) => [...previous, message]);
  }

  async function runTest(): Promise<void> {
    if (!isConnected || isRunning) {
      return;
    }

    setLogs([]);
    setIsRunning(true);

    try {
      await runExclusiveOperation("adapter-capabilities", async (send) => {
        log("[START] Reserva exclusiva adquirida.");

        const identity = await send("ATI");

        log(`[ATI] ${identity}`);

        // Tentar executar um comando externo
        // enquanto a reserva está ativa.

        try {
          await sendCommand("ATRV");

          log("[FAIL] Comando externo permitido.");
        } catch (error) {
          log(
            `[PASS] ${error instanceof Error ? error.message : String(error)}`,
          );
        }

        await delay(2000);

        const voltage = await send("ATRV");

        log(`[ATRV] ${voltage}`);

        const protocol = await send("ATDP");

        log(`[ATDP] ${protocol}`);
      });

      log("[PASS] Operação exclusiva concluída.");

      // Após liberar a reserva, um comando
      // externo deve funcionar normalmente.

      const response = await sendCommand("ATI");

      log(`[PASS] Comando externo: ${response}`);
    } catch (error) {
      log(`[ERROR] ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <section className="can-parser-test">
      <h3>Teste de operação exclusiva</h3>

      <p>Adaptador: {isConnected ? "Conectado" : "Desconectado"}</p>

      <p>Estado: {isOperationBusy ? "Ocupado" : "Disponível"}</p>

      <p>Operação ativa: {activeOperation?.type ?? "Nenhuma"}</p>

      <div className="can-parser-actions">
        <button
          type="button"
          disabled={!isConnected || isRunning || isOperationBusy}
          onClick={() => void runTest()}
        >
          {isRunning ? "Executando..." : "Executar teste"}
        </button>

        <button type="button" disabled={isRunning} onClick={() => setLogs([])}>
          Limpar
        </button>
      </div>

      <div className="can-parser-output">
        <pre>{logs.join("\n") || "Nenhum teste executado."}</pre>
      </div>
    </section>
  );
}
