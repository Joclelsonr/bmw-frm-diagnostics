/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { MockObdAdapter } from "./MockObdAdapter";
import { Elm327CanCommandBuilder } from "../services/Elm327CanCommandBuilder";
import { ObdCommandPolicy } from "../services/ObdCommandPolicy";
import { createDefaultMockCanConfiguration } from "../constants/mock-can-configuration";

const RPM_RESPONSE_7E8 = "7E8 04 41 0C 00 00";

const RPM_RESPONSE_7EC = "7EC 04 41 0C 00 00";

const builder = new Elm327CanCommandBuilder();

function normalizeResponse(response: string): string[] {
  return response
    .replace(/>/g, "")
    .split(/[\r\n]+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

async function executeCommand(
  adapter: MockObdAdapter,
  command: string,
): Promise<string[]> {
  const response = await adapter.sendCommand(command);

  return normalizeResponse(response).filter(
    (line) => line.toUpperCase() !== command.toUpperCase(),
  );
}

async function expectOk(
  adapter: MockObdAdapter,
  command: string,
): Promise<void> {
  const response = await executeCommand(adapter, command);

  assert.deepEqual(response, ["OK"], `Resposta inesperada para ${command}`);
}

async function initializeAdapter(adapter: MockObdAdapter): Promise<void> {
  const reset = await executeCommand(adapter, "ATZ");

  assert.ok(reset.some((line) => line.includes("ELM327")));

  for (const command of ["ATE0", "ATL0", "ATH1", "ATS1", "ATSP0"]) {
    await expectOk(adapter, command);
  }
}

async function withAdapter(
  callback: (adapter: MockObdAdapter) => Promise<void>,
): Promise<void> {
  const adapter = new MockObdAdapter();

  try {
    await adapter.connect();

    await initializeAdapter(adapter);

    await callback(adapter);
  } finally {
    await adapter.disconnect();
  }
}

// Testes de conexão e inicialização

test("Inicializa adaptador virtual corretamente", async () => {
  await withAdapter(async (adapter) => {
    const response = await executeCommand(adapter, "ATI");

    assert.deepEqual(response, ["ELM327 v2.1"]);

    assert.deepEqual(
      adapter.getCanConfiguration(),
      createDefaultMockCanConfiguration(),
    );
  });
});

test("Rejeita comandos com adaptador desconectado", async () => {
  const adapter = new MockObdAdapter();

  await assert.rejects(() => adapter.sendCommand("ATI"));
});

test("Preserva comandos de identificação", async () => {
  await withAdapter(async (adapter) => {
    const description = await executeCommand(adapter, "AT@1");

    const identifier = await executeCommand(adapter, "AT@2");

    assert.deepEqual(description, ["OBDII to RS232 Interpreter"]);

    assert.deepEqual(identifier, ["MOCK-ELM327-001"]);
  });
});

test("Preserva leitura de tensão do adaptador", async () => {
  await withAdapter(async (adapter) => {
    const response = await executeCommand(adapter, "ATRV");

    assert.deepEqual(response, ["12.0V"]);
  });
});

// Testes de seleção de protocolo

test("Resolve protocolo durante consulta OBD-II", async () => {
  await withAdapter(async (adapter) => {
    assert.equal(adapter.getCanConfiguration().activeProtocol, null);

    assert.deepEqual(await executeCommand(adapter, "ATDPN"), ["0"]);

    const response = await executeCommand(adapter, "0100");

    assert.ok(response.some((line) => line.startsWith("7E8 06 41 00")));

    assert.equal(adapter.getCanConfiguration().activeProtocol, "6");

    assert.deepEqual(await executeCommand(adapter, "ATDPN"), ["A6"]);

    assert.deepEqual(await executeCommand(adapter, "ATDP"), [
      "AUTO, ISO 15765-4 (CAN 11/500)",
    ]);
  });
});

test("Estabelece comunicação com protocolo explícito compatível", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP6");

    const response = await executeCommand(adapter, "010C");

    assert.deepEqual(response, [RPM_RESPONSE_7E8, RPM_RESPONSE_7EC]);

    assert.deepEqual(await executeCommand(adapter, "ATDPN"), ["6"]);

    assert.equal(adapter.getCanConfiguration().activeProtocol, "6");
  });
});

test("Recupera comunicação após protocolo incompatível", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP7");

    assert.deepEqual(await executeCommand(adapter, "010C"), ["NO DATA"]);

    assert.equal(adapter.getCanConfiguration().activeProtocol, null);

    await expectOk(adapter, "ATSP0");

    assert.deepEqual(await executeCommand(adapter, "010C"), [
      RPM_RESPONSE_7E8,
      RPM_RESPONSE_7EC,
    ]);

    assert.deepEqual(await executeCommand(adapter, "ATDPN"), ["A6"]);
  });
});

// Testes de endereçamento e filtros CAN
// 1. Aplicação de um plano de endereçamento

test("Aplica plano de endereçamento CAN", async () => {
  await withAdapter(async (adapter) => {
    const plan = builder.buildAddressing("6", "7E0", "7E8");

    for (const { command } of plan.commands) {
      await expectOk(adapter, command);
    }

    const state = adapter.getCanConfiguration();

    assert.equal(state.selectedProtocol, plan.protocol);

    assert.deepEqual(state.transmitHeader, plan.transmitHeader);

    assert.deepEqual(state.receiveAddress, plan.receiveAddress);

    assert.deepEqual(await executeCommand(adapter, "010C"), [RPM_RESPONSE_7E8]);
  });
});

// 2. Filtragem por cabeçalho TX

test("Restringe respostas pelo cabeçalho TX", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP6");

    await expectOk(adapter, "ATSH7E4");

    assert.deepEqual(await executeCommand(adapter, "010C"), [RPM_RESPONSE_7EC]);
  });
});

// 3. Filtragem por identificador RX

test("Restringe respostas pelo filtro RX", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP6");

    await expectOk(adapter, "ATCRA7E8");

    assert.deepEqual(await executeCommand(adapter, "010C"), [RPM_RESPONSE_7E8]);
  });
});

// 4. Restauração do filtro

test("Restaura recebimento padrão após remover filtro", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP6");

    await expectOk(adapter, "ATCRA7E8");

    assert.deepEqual(await executeCommand(adapter, "010C"), [RPM_RESPONSE_7E8]);

    await expectOk(adapter, "ATCRA");

    assert.deepEqual(await executeCommand(adapter, "010C"), [
      RPM_RESPONSE_7E8,
      RPM_RESPONSE_7EC,
    ]);

    assert.equal(adapter.getCanConfiguration().receiveAddress, null);
  });
});

// 5. Rejeição de configurações inválidas

test("Preserva configuração após comando CAN inválido", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP6");

    await expectOk(adapter, "ATSH7E0");

    const previous = adapter.getCanConfiguration();

    for (const command of ["ATSH800", "ATCRAFFF", "ATSP10"]) {
      assert.deepEqual(await executeCommand(adapter, command), ["?"]);

      assert.deepEqual(adapter.getCanConfiguration(), previous);
    }
  });
});

// Testes de formatação e Flow Control
// 1. Armazenamento da formatação automática

test("Armazena configuração de formatação automática CAN", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATCAF0");

    assert.equal(adapter.getCanConfiguration().autoFormatting, false);

    await expectOk(adapter, "ATCAF1");

    assert.equal(adapter.getCanConfiguration().autoFormatting, true);
  });
});

// 2. Aplicação de um plano de Flow Control

test("Aplica plano personalizado de Flow Control", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP6");

    const commands = builder.buildTransportConfiguration({
      protocol: "6",
      autoFormatting: true,

      flowControl: {
        automatic: true,
        mode: 1,
        header: "123",

        data: {
          flowStatus: 0,
          blockSize: 8,
          separationTime: 10,
        },
      },
    });

    for (const { command } of commands) {
      await expectOk(adapter, command);
    }

    const state = adapter.getCanConfiguration();

    assert.equal(state.flowControl.automatic, true);

    assert.equal(state.flowControl.mode, 1);

    assert.equal(state.flowControl.header?.hex, "123");

    assert.equal(state.flowControl.data, "30080A");
  });
});

// 3. Respostas ISO-TP incompletas

test("Interrompe resposta segmentada sem Flow Control automático", async () => {
  await withAdapter(async (adapter) => {
    const complete = await executeCommand(adapter, "0902");

    assert.equal(complete.length, 3);

    await expectOk(adapter, "ATCFC0");

    const incomplete = await executeCommand(adapter, "0902");

    assert.equal(incomplete.length, 1);

    assert.ok(incomplete[0].startsWith("7E8 10 14"));

    assert.equal(adapter.getCanConfiguration().flowControl.automatic, false);
  });
});

// 4. Recuperação das respostas segmentadas

test("Recupera resposta segmentada após reativar Flow Control", async () => {
  await withAdapter(async (adapter) => {
    const original = await executeCommand(adapter, "0902");

    assert.equal(original.length, 3);

    await expectOk(adapter, "ATCFC0");

    assert.equal((await executeCommand(adapter, "0902")).length, 1);

    await expectOk(adapter, "ATCFC1");

    const restored = await executeCommand(adapter, "0902");

    assert.deepEqual(restored, original);
  });
});

// Testes de injeção de falhas
// 1. Resposta inválida

test("Não altera configuração CAN quando recebe resposta inválida simulada", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP6");

    const previous = adapter.getCanConfiguration();

    adapter.injectFault({
      command: "ATCRA7E8",
      type: "invalid-response",
    });

    assert.deepEqual(await executeCommand(adapter, "ATCRA7E8"), ["?"]);

    assert.deepEqual(adapter.getCanConfiguration(), previous);

    // A falha deve ser consumida uma única vez.
    await expectOk(adapter, "ATCRA7E8");

    assert.equal(adapter.getCanConfiguration().receiveAddress?.hex, "7E8");
  });
});

// 2. Falha de transporte

test("Preserva configuração CAN após falha de transporte", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP6");

    const previous = adapter.getCanConfiguration();

    adapter.injectFault({
      command: "ATCFC0",
      type: "transport-error",
    });

    await assert.rejects(
      () => adapter.sendCommand("ATCFC0"),
      /Falha de transporte simulada/,
    );

    assert.deepEqual(adapter.getCanConfiguration(), previous);

    await expectOk(adapter, "ATCFC0");

    assert.equal(adapter.getCanConfiguration().flowControl.automatic, false);
  });
});

// 3. Desconexão durante configuração

test("Interrompe configuração CAN após desconexão simulada", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP6");

    adapter.injectFault({
      command: "ATCRA7E8",
      type: "disconnect",
    });

    await assert.rejects(
      () => adapter.sendCommand("ATCRA7E8"),
      /Desconexão simulada/,
    );

    await assert.rejects(() => adapter.sendCommand("ATI"));

    assert.equal(adapter.getCanConfiguration().receiveAddress, null);
  });
});

// Testes de reset e reconexão
// 1. Reset completo

test("Restaura configuração CAN após ATZ", async () => {
  await withAdapter(async (adapter) => {
    for (const command of [
      "ATSP6",
      "ATSH7E0",
      "ATCRA7E8",
      "ATCAF0",
      "ATCFC0",
      "ATFCSH123",
      "ATFCSD300000",
      "ATFCSM1",
      "ATCFC1",
    ]) {
      await expectOk(adapter, command);
    }

    assert.notDeepEqual(
      adapter.getCanConfiguration(),
      createDefaultMockCanConfiguration(),
    );

    const response = await executeCommand(adapter, "ATZ");

    assert.ok(response.some((line) => line.includes("ELM327")));

    assert.deepEqual(
      adapter.getCanConfiguration(),
      createDefaultMockCanConfiguration(),
    );
  });
});

// 2. Reconexão

test("Restaura configuração CAN após reconexão", async () => {
  await withAdapter(async (adapter) => {
    for (const command of [
      "ATSP6",
      "ATSH7E0",
      "ATCRA7E8",
      "ATCAF0",
      "ATCFC0",
    ]) {
      await expectOk(adapter, command);
    }

    await adapter.disconnect();

    await adapter.connect();

    assert.deepEqual(
      adapter.getCanConfiguration(),
      createDefaultMockCanConfiguration(),
    );

    await initializeAdapter(adapter);

    assert.deepEqual(await executeCommand(adapter, "010C"), [
      RPM_RESPONSE_7E8,
      RPM_RESPONSE_7EC,
    ]);
  });
});

// 3. Proteção do estado interno

test("Protege configuração CAN contra alterações externas", async () => {
  await withAdapter(async (adapter) => {
    await expectOk(adapter, "ATSP6");

    await expectOk(adapter, "ATCRA7E8");

    const previous = adapter.getCanConfiguration();

    const snapshot = adapter.getCanConfiguration();

    snapshot.selectedProtocol = "7";

    snapshot.receiveAddress = null;

    snapshot.flowControl.automatic = false;

    assert.deepEqual(adapter.getCanConfiguration(), previous);
  });
});

// Teste de regressão da política de segurança

test("Mantém comandos CAN bloqueados nos escopos atuais", () => {
  const policy = new ObdCommandPolicy();

  const commands = [
    "ATSP6",
    "ATSH7E0",
    "ATCRA7E8",
    "ATCRA",
    "ATCAF0",
    "ATCAF1",
    "ATCFC0",
    "ATCFC1",
    "ATFCSH123",
    "ATFCSD300000",
    "ATFCSM0",
    "ATFCSM1",
    "ATFCSM2",
  ];

  for (const command of commands) {
    assert.equal(policy.isAllowed(command, "read-only"), false, command);

    assert.equal(
      policy.isAllowed(command, "adapter-configuration"),
      false,
      command,
    );
  }

  assert.equal(policy.isAllowed("010C", "read-only"), true);

  assert.equal(policy.isAllowed("ATH0", "adapter-configuration"), true);
});
