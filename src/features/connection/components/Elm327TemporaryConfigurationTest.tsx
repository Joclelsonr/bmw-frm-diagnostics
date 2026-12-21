import { useRef, useState } from "react";

import { useObdConnection } from "../hooks/useObdConnection";

export function Elm327TemporaryConfigurationTest() {
  const {
    mode,
    isConnected,
    isOperationBusy,
    sendCommand,
    testTemporaryConfiguration,
  } = useObdConnection();

  const [logs, setLogs] = useState<string[]>([]);

  const [isRunning, setIsRunning] = useState(false);

  const runningLock = useRef(false);

  const canRun =
    mode === "mock" && isConnected && !isOperationBusy && !isRunning;

  function addLog(message: string) {
    setLogs((current) => [...current, message]);
  }

  function assert(condition: boolean, message: string): void {
    if (!condition) {
      throw new Error(message);
    }

    addLog(`[OK] ${message}`);
  }

  async function runTests() {
    if (!canRun || runningLock.current) {
      return;
    }

    runningLock.current = true;

    setIsRunning(true);

    setLogs([]);

    try {
      // Teste 1: Configuração inicial.
      const initial = await sendCommand("010C");

      addLog(`Resposta inicial:\n${initial}`);

      assert(
        initial.includes("7E8 04 41 0C"),
        "Configuração padrão confirmada.",
      );

      // Teste 2: Configuração temporária.
      const temporary = await testTemporaryConfiguration();

      addLog(`Resposta temporária:\n${temporary}`);

      assert(
        !temporary.includes("7E8") && temporary.includes("410C0000"),
        "Cabeçalhos e espaços desativados.",
      );

      // Teste 3: Restauração automática.
      const restored = await sendCommand("010C");

      addLog(`Resposta restaurada:\n${restored}`);

      assert(restored === initial, "Configuração padrão restaurada.");

      // Teste 4: Exclusividade.
      const operation = testTemporaryConfiguration();

      let concurrentBlocked = false;

      try {
        await sendCommand("ATI");
      } catch {
        concurrentBlocked = true;
      }

      await operation;

      assert(concurrentBlocked, "Operação concorrente bloqueada.");

      // Teste 5: Exceção durante a tarefa.
      let taskErrorReceived = false;

      try {
        await testTemporaryConfiguration(true);
      } catch (error) {
        taskErrorReceived =
          error instanceof Error &&
          error.message === "Falha simulada durante a operação.";
      }

      assert(taskErrorReceived, "Exceção da tarefa propagada.");

      // Teste 6: Restauração após exceção.
      const afterError = await sendCommand("010C");

      assert(afterError === initial, "Configuração restaurada após exceção.");

      // Teste 7: Política pública preservada.
      let configurationBlocked = false;

      try {
        await sendCommand("ATH0");
      } catch {
        configurationBlocked = true;
      }

      assert(
        configurationBlocked,
        "Configuração bloqueada no executor público.",
      );

      // Teste 8: Disponibilidade final.
      const identity = await sendCommand("ATI");

      assert(
        identity.includes("ELM327"),
        "Adaptador disponível após os testes.",
      );

      addLog("TODOS OS TESTES CONCLUÍDOS.");
    } catch (error) {
      addLog(
        `[ERRO] ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      runningLock.current = false;

      setIsRunning(false);
    }
  }

  return (
    <section className="panel can-parser-test">
      <h3>Teste de configuração temporária</h3>

      <p className="dashboard-muted">
        Validação da exclusividade e restauração automática do ELM327.
      </p>

      {mode !== "mock" && (
        <p className="dashboard-muted">Disponível somente no simulador.</p>
      )}

      <div className="can-parser-actions">
        <button
          type="button"
          className="connection-button"
          onClick={runTests}
          disabled={!canRun}
        >
          {isRunning ? "Executando testes..." : "Executar testes"}
        </button>

        <button
          type="button"
          className="connection-button"
          onClick={() => setLogs([])}
          disabled={isRunning}
        >
          Limpar
        </button>
      </div>

      <pre className="can-parser-output">
        {logs.length > 0 ? logs.join("\n") : "Aguardando execução dos testes."}
      </pre>
    </section>
  );
}
