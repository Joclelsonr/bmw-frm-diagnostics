import { useState } from "react";

import { Elm327Service } from "../services/Elm327Service";
import { MockObdAdapter } from "../adapters/MockObdAdapter";
import { Elm327ConfigurationService } from "../services/Elm327ConfigurationService";

export function Elm327ConfigurationTest() {
  const [logs, setLogs] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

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
    if (isRunning) return;

    setLogs([]);
    setIsRunning(true);

    const adapter = new MockObdAdapter();

    const elm327 = new Elm327Service(adapter);

    const service = new Elm327ConfigurationService(async (command) => {
      addLog(`> ${command}`);

      const response = await elm327.sendCommand(command);

      addLog(`< ${response}`);

      return response;
    });

    try {
      // Teste 1: Estado inicial
      assert(
        service.getState().status === "unknown",
        "Estado inicial desconhecido.",
      );

      // Teste 2: Inicialização
      await adapter.connect();

      await elm327.initialize();

      service.markInitialized();

      assert(
        service.getState().status === "default",
        "Perfil padrão registrado.",
      );

      // Teste 3: Alterar cabeçalhos
      const first = await service.apply({
        headers: false,
      });

      assert(first.success, "Configuração aplicada.");

      assert(
        first.commands.length === 1 && first.commands[0]?.command === "ATH0",
        "Somente ATH0 foi executado.",
      );

      assert(
        service.getState().configuration?.headers === false,
        "Cabeçalhos desativados.",
      );

      // Teste 4: Configuração repetida
      const repeated = await service.apply({
        headers: false,
      });

      assert(
        repeated.success && repeated.commands.length === 0,
        "Comandos desnecessários não foram enviados.",
      );

      // Teste 5: Alteração de múltiplos campos
      const multiple = await service.apply({
        echo: true,
        spaces: false,
      });

      assert(
        multiple.success && multiple.commands.length === 2,
        "Múltiplas configurações aplicadas.",
      );

      // Teste 6: Restaurar padrão
      const restored = await service.restoreDefault();

      assert(restored.success, "Configuração restaurada.");

      assert(
        service.getState().status === "default",
        "Estado padrão recuperado.",
      );

      // Teste 7: Consulta após restauração
      const response = await elm327.sendCommand("010C");

      assert(
        response.includes("7E8 04 41 0C"),
        "Cabeçalhos e espaços restaurados.",
      );

      // Teste 8: Configuração não autorizada
      let rejected = false;

      try {
        await service.apply({
          protocol: "6",
        });
      } catch {
        rejected = true;
      }

      assert(rejected, "Alteração de protocolo bloqueada.");

      // Teste 9: Falha parcial simulada
      const failingService = new Elm327ConfigurationService(async (command) => {
        return command === "ATS0" ? "?" : "OK";
      });

      failingService.markInitialized();

      const failure = await failingService.apply({
        headers: false,
        spaces: false,
      });

      assert(!failure.success, "Falha de configuração identificada.");

      assert(
        failure.commands.length === 2 &&
          failure.commands[0]?.success === true &&
          failure.commands[1]?.success === false,
        "Falha parcial registrada.",
      );

      assert(
        failingService.getState().status === "error",
        "Estado de erro registrado.",
      );

      assert(
        failingService.getState().configuration === null,
        "Configuração desconhecida após falha.",
      );

      // Teste 10: Bloquear novas alterações
      let blocked = false;

      try {
        await failingService.apply({
          headers: true,
        });
      } catch {
        blocked = true;
      }

      assert(blocked, "Alterações bloqueadas após falha.");

      addLog("TODOS OS TESTES CONCLUÍDOS.");
    } catch (error) {
      addLog(
        `[ERRO] ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      try {
        await adapter.disconnect();
      } finally {
        setIsRunning(false);
      }
    }
  }

  return (
    <section className="panel can-parser-test">
      <h3>Teste de configuração ELM327</h3>

      <p className="dashboard-muted">Teste isolado utilizando o simulador.</p>

      <div className="can-parser-actions">
        <button
          type="button"
          className="connection-button"
          onClick={runTests}
          disabled={isRunning}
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
