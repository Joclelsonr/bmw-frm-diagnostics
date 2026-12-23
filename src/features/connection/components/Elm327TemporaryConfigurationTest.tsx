import { useRef, useState } from "react";

import { useObdConnection } from "../hooks/useObdConnection";

import type { MockObdFault } from "../types/mock-obd.types";

interface RecoveryTestCase {
  name: string;
  fault: MockObdFault;
}

const RECOVERY_TEST_CASES: RecoveryTestCase[] = [
  {
    name: "Falha inicial na configuração",
    fault: {
      command: "ATH0",
      type: "invalid-response",
    },
  },
  {
    name: "Falha parcial na configuração",
    fault: {
      command: "ATS0",
      type: "invalid-response",
    },
  },
  {
    name: "Resposta inválida durante restauração",
    fault: {
      command: "ATH1",
      type: "invalid-response",
    },
  },
  {
    name: "Erro de transporte durante restauração",
    fault: {
      command: "ATH1",
      type: "transport-error",
    },
  },
  {
    name: "Desconexão durante a consulta",
    fault: {
      command: "010C",
      type: "disconnect",
    },
  },
  {
    name: "Desconexão durante restauração",
    fault: {
      command: "ATH1",
      type: "disconnect",
    },
  },
];

export function Elm327TemporaryConfigurationTest() {
  const {
    mode,
    status,
    isConnected,
    isOperationBusy,
    sendCommand,
    testFrmCommunication,
    testCanCommunication,
    testConfigurationFailure,
    testTemporaryConfiguration,
  } = useObdConnection();

  const [logs, setLogs] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState(0);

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

  async function runRecoveryTest() {
    if (!canRun || runningLock.current) {
      return;
    }

    const scenario = RECOVERY_TEST_CASES[selectedScenario];

    if (!scenario) {
      return;
    }

    runningLock.current = true;

    setIsRunning(true);

    setLogs([]);

    try {
      addLog(`Cenário: ${scenario.name}`);

      addLog(`Comando: ${scenario.fault.command}`);

      addLog(`Falha: ${scenario.fault.type}`);

      const initial = await sendCommand("010C");

      assert(
        initial.includes("7E8 04 41 0C"),
        "Configuração inicial confirmada.",
      );

      let operationFailed = false;

      try {
        await testConfigurationFailure(scenario.fault);
      } catch (error) {
        operationFailed = true;

        addLog(
          `[FALHA ESPERADA] ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }

      assert(operationFailed, "Falha crítica identificada.");

      let commandBlocked = false;

      try {
        await sendCommand("ATI");
      } catch {
        commandBlocked = true;
      }

      assert(commandBlocked, "Novas consultas foram bloqueadas.");

      addLog("");

      addLog("TESTE DE FALHA CONCLUÍDO.");

      addLog("Desconecte e reconecte o simulador.");

      addLog("Depois, execute a validação de recuperação.");
    } catch (error) {
      addLog(
        `[ERRO] ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      runningLock.current = false;

      setIsRunning(false);
    }
  }

  async function validateRecovery() {
    if (!canRun || runningLock.current) {
      return;
    }

    runningLock.current = true;

    setIsRunning(true);

    try {
      addLog("");

      addLog("Validando recuperação...");

      const identity = await sendCommand("ATI");

      assert(
        identity.includes("ELM327"),
        "Adaptador identificado após reconexão.",
      );

      const response = await sendCommand("010C");

      assert(
        response.includes("7E8 04 41 0C") && response.includes("7EC 04 41 0C"),
        "Perfil de formatação recuperado.",
      );

      const voltage = await sendCommand("ATRV");

      assert(voltage.includes("V"), "Consulta de tensão disponível.");

      addLog("RECUPERAÇÃO CONCLUÍDA.");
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

      <div className="can-parser-actions">
        <select
          value={selectedScenario}
          disabled={!canRun}
          onChange={(event) => setSelectedScenario(Number(event.target.value))}
        >
          {RECOVERY_TEST_CASES.map((scenario, index) => (
            <option key={scenario.name} value={index}>
              {scenario.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="connection-button"
          disabled={!canRun}
          onClick={runRecoveryTest}
        >
          Simular falha
        </button>

        <button
          type="button"
          className="connection-button"
          disabled={!canRun}
          onClick={validateRecovery}
        >
          Validar recuperação
        </button>
      </div>

      <button
        type="button"
        disabled={!isConnected || isOperationBusy || mode !== "bluetooth"}
        onClick={async () => {
          try {
            const result = await testCanCommunication();

            console.log("[CAN TEST] Resultado:", result);

            console.table(result.results);
          } catch (error) {
            console.error("[CAN TEST] Erro:", error);
          }
        }}
      >
        Testar comunicação CAN
      </button>

      <button
        type="button"
        disabled={!isConnected || isOperationBusy || mode !== "bluetooth"}
        onClick={async () => {
          try {
            const result = await testFrmCommunication();

            console.log("[FRM TEST] Resultado:", result);

            console.table(result.results);
          } catch (error) {
            console.error("[FRM TEST] Erro:", error);
          }
        }}
      >
        Testar comunicação FRM3
      </button>

      <p className="dashboard-muted">Estado da conexão: {status}</p>

      <pre className="can-parser-output">
        {logs.length > 0 ? logs.join("\n") : "Aguardando execução dos testes."}
      </pre>
    </section>
  );
}
