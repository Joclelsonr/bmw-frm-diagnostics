import { useState } from "react";

import { ObdOperationManager } from "../services/ObdOperationManager";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function ObdOperationManagerTest() {
  const [manager] = useState(() => new ObdOperationManager());

  const [logs, setLogs] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  function log(message: string): void {
    setLogs((previous) => [...previous, message]);
  }

  async function runTests(): Promise<void> {
    if (isRunning) {
      return;
    }

    setIsRunning(true);
    setLogs([]);

    const unsubscribe = manager.subscribe((state) => {
      log(`[STATE] ${state.activeOperation?.type ?? "available"}`);
    });

    try {
      // Teste 1: aquisição e liberação.

      log("[TESTE 1] Aquisição e liberação");

      const lease = manager.acquire("diagnostics");

      log(`Reserva ativa: ${lease.isActive()}`);
      log(`Adaptador ocupado: ${manager.isBusy()}`);

      lease.release();

      log(`Adaptador ocupado: ${manager.isBusy()}`);

      // Teste 2: operações concorrentes.

      log("[TESTE 2] Operações concorrentes");

      await manager.runExclusive("bmw-diagnostics", async () => {
        try {
          manager.acquire("terminal");

          log("[FAIL] Reserva concorrente aceita.");
        } catch (error) {
          log(`[PASS] ${getErrorMessage(error)}`);
        }

        await delay(1000);
      });

      // Teste 3: liberação após exceção.

      log("[TESTE 3] Liberação após exceção");

      try {
        await manager.runExclusive("adapter-capabilities", async () => {
          await delay(500);

          throw new Error("Erro simulado.");
        });
      } catch (error) {
        log(getErrorMessage(error));
      }

      log(
        manager.isBusy()
          ? "[FAIL] Adaptador permaneceu ocupado."
          : "[PASS] Reserva liberada após exceção.",
      );

      // Teste 4: invalidação de reserva antiga.

      log("[TESTE 4] Invalidação de reserva");

      const oldLease = manager.acquire("live-monitoring");

      manager.invalidate();

      const newLease = manager.acquire("bmw-discovery");

      oldLease.release();

      log(
        newLease.isActive()
          ? "[PASS] Nova reserva preservada."
          : "[FAIL] Nova reserva foi liberada.",
      );

      log(
        !oldLease.isActive()
          ? "[PASS] Reserva antiga inválida."
          : "[FAIL] Reserva antiga permanece ativa.",
      );

      // Teste 5: validação de propriedade.

      log("[TESTE 5] Validação de propriedade");

      try {
        manager.assertOwner(oldLease.operation.id);

        log("[FAIL] Proprietário inválido aceito.");
      } catch (error) {
        log(`[PASS] ${getErrorMessage(error)}`);
      }

      manager.assertOwner(newLease.operation.id);

      log("[PASS] Proprietário atual validado.");

      newLease.release();

      log("[FINAL] Testes concluídos.");
    } catch (error) {
      log(`[ERROR] ${getErrorMessage(error)}`);
    } finally {
      manager.invalidate();

      unsubscribe();

      setIsRunning(false);
    }
  }

  return (
    <section className="can-parser-test">
      <h3>ObdOperationManager — Testes</h3>

      <div className="can-parser-actions">
        <button
          type="button"
          disabled={isRunning}
          onClick={() => void runTests()}
        >
          {isRunning ? "Executando testes..." : "Executar testes"}
        </button>

        <button type="button" disabled={isRunning} onClick={() => setLogs([])}>
          Limpar
        </button>
      </div>

      <div className="can-parser-output">
        <h4>Resultado</h4>

        <pre>{logs.join("\n") || "Nenhum teste executado."}</pre>
      </div>
    </section>
  );
}
