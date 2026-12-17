import { useState } from "react";

import { ObdCommandPolicy } from "../services/ObdCommandPolicy";

import type { ObdCommandScope } from "../types/obd-command-policy.types";

interface PolicyTestCase {
  command: string;
  scope: ObdCommandScope;
  expected: boolean;
  description: string;
}

const TEST_CASES: PolicyTestCase[] = [
  {
    command: "ATI",
    scope: "read-only",
    expected: true,
    description: "Consulta ao adaptador",
  },
  {
    command: "010C",
    scope: "read-only",
    expected: true,
    description: "Consulta ao veículo",
  },
  {
    command: "ati",
    scope: "read-only",
    expected: true,
    description: "Normalização de letras",
  },
  {
    command: "01 0C",
    scope: "read-only",
    expected: true,
    description: "Normalização de espaços",
  },
  {
    command: "ATH0",
    scope: "read-only",
    expected: false,
    description: "Configuração bloqueada no terminal",
  },
  {
    command: "ATH0",
    scope: "adapter-configuration",
    expected: true,
    description: "Configuração interna autorizada",
  },
  {
    command: "ATE1",
    scope: "adapter-configuration",
    expected: true,
    description: "Alteração de eco autorizada",
  },
  {
    command: "ATL0",
    scope: "adapter-configuration",
    expected: true,
    description: "Alteração de line feeds autorizada",
  },
  {
    command: "ATS1",
    scope: "adapter-configuration",
    expected: true,
    description: "Alteração de espaços autorizada",
  },
  {
    command: "ATI",
    scope: "adapter-configuration",
    expected: false,
    description: "Consulta bloqueada no contexto de configuração",
  },
  {
    command: "010C",
    scope: "adapter-configuration",
    expected: false,
    description: "Consulta ao veículo bloqueada na configuração",
  },
  {
    command: "ATZ",
    scope: "adapter-configuration",
    expected: false,
    description: "Reset não autorizado",
  },
  {
    command: "ATSP0",
    scope: "adapter-configuration",
    expected: false,
    description: "Alteração de protocolo bloqueada",
  },
  {
    command: "ATSH",
    scope: "adapter-configuration",
    expected: false,
    description: "Cabeçalho CAN não autorizado",
  },
  {
    command: "04",
    scope: "read-only",
    expected: false,
    description: "Limpeza de falhas bloqueada",
  },
  {
    command: "04",
    scope: "adapter-configuration",
    expected: false,
    description: "Limpeza de falhas bloqueada internamente",
  },
  {
    command: "ATI\rATH0",
    scope: "read-only",
    expected: false,
    description: "Múltiplos comandos bloqueados",
  },
  {
    command: "ATI\n",
    scope: "read-only",
    expected: false,
    description: "Quebra de linha final bloqueada",
  },
  {
    command: "ATH0\r",
    scope: "adapter-configuration",
    expected: false,
    description: "Caractere de controle bloqueado",
  },
  {
    command: "FFFF",
    scope: "read-only",
    expected: false,
    description: "Comando desconhecido bloqueado",
  },
  {
    command: "",
    scope: "read-only",
    expected: false,
    description: "Comando vazio bloqueado",
  },
];

export function ObdCommandPolicyTest() {
  const [logs, setLogs] = useState<string[]>([]);

  function runTests() {
    const policy = new ObdCommandPolicy();

    const results: string[] = [];

    let passed = 0;

    let failed = 0;

    for (const test of TEST_CASES) {
      const result = policy.validate(test.command, test.scope);

      const success = result.allowed === test.expected;

      if (success) {
        passed += 1;
      } else {
        failed += 1;
      }

      results.push(
        [
          success ? "[OK]" : "[ERRO]",
          test.description,
          `Comando: ${JSON.stringify(test.command)}`,
          `Scope: ${test.scope}`,
          `Esperado: ${test.expected}`,
          `Recebido: ${result.allowed}`,
        ].join(" | "),
      );
    }

    results.push("");

    // Validar assertAllowed
    try {
      const normalized = policy.assertAllowed("01 0c");

      if (normalized !== "010C") {
        throw new Error("Normalização incorreta.");
      }

      passed += 1;

      results.push("[OK] assertAllowed retorna comando normalizado.");
    } catch {
      failed += 1;

      results.push("[ERRO] Falha na normalização de assertAllowed.");
    }

    try {
      policy.assertAllowed("ATH0");

      failed += 1;

      results.push("[ERRO] assertAllowed permitiu comando restrito.");
    } catch {
      passed += 1;

      results.push("[OK] assertAllowed bloqueia comando restrito.");
    }

    results.push("");

    results.push(`Total: ${passed + failed}`);

    results.push(`Sucesso: ${passed}`);

    results.push(`Falhas: ${failed}`);

    results.push(
      failed === 0
        ? "TODOS OS TESTES CONCLUÍDOS."
        : "EXISTEM TESTES COM FALHA.",
    );

    setLogs(results);
  }

  return (
    <section className="panel can-parser-test">
      <h3>Teste da política de comandos OBD-II</h3>

      <p className="dashboard-muted">
        Validação isolada dos contextos de autorização.
      </p>

      <div className="can-parser-actions">
        <button type="button" className="connection-button" onClick={runTests}>
          Executar testes
        </button>

        <button
          type="button"
          className="connection-button"
          onClick={() => setLogs([])}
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
