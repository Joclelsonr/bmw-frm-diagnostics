/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { MockObdAdapter } from "../adapters/MockObdAdapter";

import { createDefaultElm327Configuration } from "../constants/elm327-configuration";

import { readMockConfigurationKnowledge } from "./mock-configuration-knowledge";

import {
  getConfigurationKnowledgeValues,
  getConfigurationKnowledgeSummary,
  isConfigurationFullyKnown,
} from "./elm327-configuration-knowledge";

async function createConnectedAdapter() {
  const adapter = new MockObdAdapter();

  await adapter.connect();

  return adapter;
}

async function executeCommands(
  adapter: MockObdAdapter,
  commands: string[],
): Promise<void> {
  for (const command of commands) {
    const response = await adapter.sendCommand(command);

    const normalized = response
      .replace(/>/g, "")
      .split(/[\r\n]+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .filter((line) => line !== command)
      .join("\n");

    assert.equal(normalized, "OK", `Falha ao executar ${command}`);
  }
}

async function initializeAdapter(adapter: MockObdAdapter): Promise<void> {
  await executeCommands(adapter, ["ATE0", "ATL0", "ATH1", "ATS1", "ATSP0"]);
}

test("Consulta configuração efetiva após conexão", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const configuration = adapter.getConfiguration();

  assert.equal(configuration.echo, true);
  assert.equal(configuration.lineFeeds, true);
  assert.equal(configuration.headers, false);
  assert.equal(configuration.spaces, true);
  assert.equal(configuration.protocol, "0");
  assert.deepEqual(configuration.can, createDefaultElm327Configuration().can);
});

test("Consulta configuração efetiva após inicialização", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  await initializeAdapter(adapter);

  assert.deepEqual(
    adapter.getConfiguration(),
    createDefaultElm327Configuration(),
  );
});

test("Consulta alterações nas configurações de formatação", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  await executeCommands(adapter, ["ATE0", "ATL0", "ATH1", "ATS0"]);

  const configuration = adapter.getConfiguration();

  assert.equal(configuration.echo, false);
  assert.equal(configuration.lineFeeds, false);
  assert.equal(configuration.headers, true);
  assert.equal(configuration.spaces, false);
});

test("Consulta configuração personalizada de endereçamento CAN", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  await executeCommands(adapter, ["ATSP6", "ATSH7E0", "ATCRA7E8", "ATCAF0"]);

  const configuration = adapter.getConfiguration();

  assert.equal(configuration.protocol, "6");
  assert.equal(configuration.can.transmitHeader, "7E0");
  assert.equal(configuration.can.receiveAddress, "7E8");
  assert.equal(configuration.can.autoFormatting, false);
});

test("Consulta configuração personalizada de Flow Control", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  await executeCommands(adapter, [
    "ATSP6",
    "ATCFC0",
    "ATFCSH123",
    "ATFCSD30080A",
    "ATFCSM1",
    "ATCFC1",
  ]);

  assert.deepEqual(adapter.getConfiguration().can.flowControl, {
    automatic: true,
    mode: 1,
    header: "123",
    data: "30080A",
  });
});

test("Rejeita consulta com adaptador desconectado", () => {
  const adapter = new MockObdAdapter();

  assert.throws(() => adapter.getConfiguration(), /simulador desconectado/);
});

test("Rejeita consulta durante execução de comando", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const pending = adapter.sendCommand("ATH1");

  try {
    assert.throws(() => adapter.getConfiguration(), /durante um comando/);
  } finally {
    await pending;
  }

  assert.equal(adapter.getConfiguration().headers, true);
});

test("Snapshot não permite modificar estado interno", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const original = adapter.getConfiguration();

  const snapshot = adapter.getConfiguration();

  snapshot.echo = false;
  snapshot.protocol = "9";
  snapshot.can.transmitHeader = "123";
  snapshot.can.flowControl.automatic = false;
  snapshot.can.flowControl.data = "300000";

  assert.deepEqual(adapter.getConfiguration(), original);
});

test("Preserva protocolo selecionado após detecção automática", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  await adapter.sendCommand("0100");

  assert.equal(adapter.getCanConfiguration().activeProtocol, "6");
  assert.equal(adapter.getConfiguration().protocol, "0");
});

test("Obtém conhecimento completo do simulador", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const knowledge = readMockConfigurationKnowledge(adapter);

  assert.equal(isConfigurationFullyKnown(knowledge), true);
  assert.deepEqual(getConfigurationKnowledgeSummary(knowledge), {
    total: 12,
    known: 12,
    unknown: 0,
    complete: true,
  });
});

test("Registra evidência simulator-state em todas as propriedades", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const knowledge = readMockConfigurationKnowledge(adapter);
  const values = getConfigurationKnowledgeValues(knowledge);

  for (const value of values) {
    assert.equal(value.status, "known");

    if (value.status === "known") {
      assert.equal(value.evidence, "simulator-state");
    }
  }
});

test("Registra o mesmo timestamp para todo o snapshot", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const startedAt = Date.now();
  const knowledge = readMockConfigurationKnowledge(adapter);
  const finishedAt = Date.now();
  const values = getConfigurationKnowledgeValues(knowledge);

  const timestamps = values.map((value) => {
    assert.equal(value.status, "known");

    if (value.status !== "known") {
      throw new Error("Valor desconhecido.");
    }

    return value.confirmedAt;
  });

  assert.equal(new Set(timestamps).size, 1);

  for (const timestamp of timestamps) {
    assert.ok(timestamp >= startedAt);
    assert.ok(timestamp <= finishedAt);
  }
});

test("Conhecimento representa configuração efetiva e não desejada", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const knowledge = readMockConfigurationKnowledge(adapter);

  assert.equal(knowledge.echo.status, "known");
  assert.equal(knowledge.headers.status, "known");

  if (knowledge.echo.status === "known") {
    assert.equal(knowledge.echo.value, true);
  }

  if (knowledge.headers.status === "known") {
    assert.equal(knowledge.headers.value, false);
  }
});

test("Reconhece ausência de filtro RX como valor conhecido", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const knowledge = readMockConfigurationKnowledge(adapter);
  const receiveAddress = knowledge.can.receiveAddress;

  assert.equal(receiveAddress.status, "known");

  if (receiveAddress.status === "known") {
    assert.equal(receiveAddress.value, null);
  }
});

test("Rejeita leitura de adaptador não simulado", () => {
  assert.throws(
    () => readMockConfigurationKnowledge({}),
    /exclusiva do simulador/,
  );
});

test("Rejeita objeto que apenas declara modo mock", () => {
  assert.throws(
    () =>
      readMockConfigurationKnowledge({
        mode: "mock",
        isMock: true,
      }),
    /exclusiva do simulador/,
  );
});

test("Rejeita conhecimento de simulador desconectado", () => {
  const adapter = new MockObdAdapter();

  assert.throws(
    () => readMockConfigurationKnowledge(adapter),
    /simulador desconectado/,
  );
});

test("Obtém novo conhecimento após alteração da configuração", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const before = readMockConfigurationKnowledge(adapter);

  await executeCommands(adapter, ["ATSP6", "ATSH7E0", "ATCRA7E8"]);

  const after = readMockConfigurationKnowledge(adapter);

  assert.equal(before.can.receiveAddress.status, "known");
  assert.equal(after.can.receiveAddress.status, "known");

  if (
    before.can.receiveAddress.status === "known" &&
    after.can.receiveAddress.status === "known"
  ) {
    assert.equal(before.can.receiveAddress.value, null);
    assert.equal(after.can.receiveAddress.value, "7E8");
  }
});

test("Consulta configuração redefinida após ATZ", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const original = adapter.getConfiguration();

  await executeCommands(adapter, [
    "ATE0",
    "ATH1",
    "ATSP6",
    "ATSH7E0",
    "ATCRA7E8",
    "ATCAF0",
    "ATCFC0",
  ]);

  const response = await adapter.sendCommand("ATZ");

  assert.match(response, /ELM327/i);
  assert.deepEqual(adapter.getConfiguration(), original);
});

test("Impede novo conhecimento após desconexão simulada", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  assert.equal(
    isConfigurationFullyKnown(readMockConfigurationKnowledge(adapter)),
    true,
  );

  adapter.simulateDisconnect();

  assert.throws(
    () => readMockConfigurationKnowledge(adapter),
    /simulador desconectado/,
  );
});

test("Obtém configuração redefinida após reconexão", async (t) => {
  const adapter = await createConnectedAdapter();

  t.after(() => adapter.disconnect());

  const original = adapter.getConfiguration();

  await executeCommands(adapter, ["ATH1", "ATSP6", "ATSH7E0", "ATCRA7E8"]);

  await adapter.disconnect();
  await adapter.connect();

  assert.deepEqual(adapter.getConfiguration(), original);
  assert.equal(
    isConfigurationFullyKnown(readMockConfigurationKnowledge(adapter)),
    true,
  );
});
