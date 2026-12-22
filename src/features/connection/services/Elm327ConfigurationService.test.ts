/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { MockObdAdapter } from "../adapters/MockObdAdapter";

import { Elm327ConfigurationService } from "./Elm327ConfigurationService";

import { createDefaultElm327Configuration } from "../constants/elm327-configuration";

import {
  getKnownConfiguration,
  getConfigurationKnowledgeSummary,
} from "../utils/elm327-configuration-knowledge";

import type { Elm327ConfigurationExecutor } from "../types/elm327-configuration.types";

async function createFixture(executor?: Elm327ConfigurationExecutor) {
  const adapter = new MockObdAdapter();

  await adapter.connect();

  for (const command of ["ATE0", "ATL0", "ATH1", "ATS1", "ATSP0"]) {
    const response = await adapter.sendCommand(command);

    assert.match(response, /\bOK\b/);
  }

  const commands: string[] = [];

  const service = new Elm327ConfigurationService(async (command) => {
    commands.push(command);

    if (executor) {
      return executor(command);
    }

    return adapter.sendCommand(command);
  });

  service.synchronizeFromSimulator(adapter);

  return {
    adapter,
    service,
    commands,
  };
}

test("Inicia com configuração completamente desconhecida", () => {
  const service = new Elm327ConfigurationService(async () => "OK");

  assert.equal(service.getState().status, "unknown");
  assert.equal(service.getState().configuration, null);
  assert.equal(
    getConfigurationKnowledgeSummary(service.getKnowledge()).known,
    0,
  );
});

test("Inicia com configuração desejada padrão", () => {
  const service = new Elm327ConfigurationService(async () => "OK");

  assert.deepEqual(
    service.getDesiredConfiguration(),
    createDefaultElm327Configuration(),
  );
});

test("MarkInitialized confirma somente cinco propriedades", () => {
  const service = new Elm327ConfigurationService(async () => "OK");

  service.markInitialized();

  assert.deepEqual(getConfigurationKnowledgeSummary(service.getKnowledge()), {
    total: 12,
    known: 5,
    unknown: 7,
    complete: false,
  });

  assert.equal(service.getState().configuration, null);
  assert.equal(service.getState().status, "unknown");
});

test("Não reconstrói configuração incompleta", () => {
  const service = new Elm327ConfigurationService(async () => "OK");

  service.markInitialized();

  assert.equal(getKnownConfiguration(service.getKnowledge()), null);
});

test("Bloqueia aplicação com conhecimento incompleto", async () => {
  const commands: string[] = [];

  const service = new Elm327ConfigurationService(async (command) => {
    commands.push(command);

    return "OK";
  });

  service.markInitialized();

  await assert.rejects(
    () => service.apply({ headers: false }),
    /não está completamente conhecida/,
  );

  assert.deepEqual(commands, []);
});

test("Sincroniza conhecimento completo do simulador", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  assert.equal(
    getConfigurationKnowledgeSummary(service.getKnowledge()).known,
    12,
  );
  assert.deepEqual(
    service.getState().configuration,
    adapter.getConfiguration(),
  );
  assert.equal(service.getState().status, "default");
});

test("Sincroniza configuração diferente do padrão", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  await adapter.sendCommand("ATH0");

  service.synchronizeFromSimulator(adapter);

  assert.equal(service.getState().status, "custom");
  assert.equal(service.getState().configuration?.headers, false);
  assert.equal(service.getDesiredConfiguration().headers, false);
});

test("Rejeita sincronização de adaptador não simulado", () => {
  const service = new Elm327ConfigurationService(async () => "OK");

  assert.throws(
    () => service.synchronizeFromSimulator({}),
    /exclusiva do simulador/,
  );
  assert.equal(service.getState().status, "error");
});

test("Invalida conhecimento quando sincronização falha", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  await adapter.disconnect();

  assert.throws(
    () => service.synchronizeFromSimulator(adapter),
    /simulador desconectado/,
  );
  assert.equal(
    getConfigurationKnowledgeSummary(service.getKnowledge()).known,
    0,
  );
  assert.equal(service.getState().configuration, null);
});

test("Snapshots não modificam rastreamento interno", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  const original = service.getTrackingState();
  const snapshot = service.getTrackingState();

  snapshot.desired.headers = false;
  snapshot.knowledge.headers = {
    status: "unknown",
    reason: "Alteração externa",
  };

  assert.deepEqual(service.getTrackingState(), original);
});

test("Aplica configuração e atualiza conhecimento", async (t) => {
  const { adapter, service, commands } = await createFixture();

  t.after(() => adapter.disconnect());

  const result = await service.apply({
    headers: false,
    spaces: false,
  });

  assert.equal(result.success, true);
  assert.deepEqual(commands, ["ATH0", "ATS0"]);
  assert.deepEqual(result.configuration, adapter.getConfiguration());
  assert.equal(service.getState().status, "custom");
  assert.equal(service.getDesiredConfiguration().headers, false);
});

test("Registra evidência após comando confirmado", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  await service.apply({
    headers: false,
  });

  const headers = service.getKnowledge().headers;

  assert.equal(headers.status, "known");

  if (headers.status === "known") {
    assert.equal(headers.value, false);
    assert.equal(headers.evidence, "command-acknowledged");
  }
});

test("Preserva evidências das propriedades não modificadas", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  const before = service.getKnowledge();

  await service.apply({
    headers: false,
  });

  const after = service.getKnowledge();

  assert.deepEqual(after.echo, before.echo);
  assert.deepEqual(after.spaces, before.spaces);
  assert.deepEqual(after.protocol, before.protocol);
  assert.deepEqual(after.can, before.can);
});

test("Não executa comandos desnecessários", async (t) => {
  const { adapter, service, commands } = await createFixture();

  t.after(() => adapter.disconnect());

  const before = service.getKnowledge();

  const result = await service.apply({
    headers: true,
    spaces: true,
  });

  assert.equal(result.success, true);
  assert.deepEqual(commands, []);
  assert.deepEqual(service.getKnowledge(), before);
});

test("Marca propriedade como desconhecida durante comando", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  const pending = service.apply({
    headers: false,
  });

  try {
    assert.equal(service.getKnowledge().headers.status, "unknown");
    assert.equal(service.getState().status, "applying");
    assert.equal(service.getState().configuration, null);
  } finally {
    const result = await pending;

    assert.equal(result.success, true);
  }
  assert.equal(service.getKnowledge().headers.status, "known");
});

test("Restaura configuração padrão e conhecimento", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  await service.apply({
    headers: false,
    spaces: false,
  });

  const restored = await service.restoreDefault();

  assert.equal(restored.success, true);
  assert.deepEqual(restored.configuration, createDefaultElm327Configuration());
  assert.deepEqual(restored.configuration, adapter.getConfiguration());
  assert.equal(service.getState().status, "default");
  assert.equal(
    getConfigurationKnowledgeSummary(service.getKnowledge()).known,
    12,
  );
});

test("Restaura valores originais diferentes do padrão", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  await adapter.sendCommand("ATS0");

  service.synchronizeFromSimulator(adapter);

  const original = adapter.getConfiguration();

  await service.apply({
    headers: false,
    spaces: true,
  });

  const restored = await service.apply({
    echo: original.echo,
    lineFeeds: original.lineFeeds,
    headers: original.headers,
    spaces: original.spaces,
  });

  assert.equal(restored.success, true);
  assert.deepEqual(adapter.getConfiguration(), original);
  assert.deepEqual(restored.configuration, original);
  assert.equal(service.getState().status, "custom");
});

test("Invalida todo conhecimento após resposta inválida", async (t) => {
  const { adapter, service } = await createFixture(async () => "?");

  t.after(() => adapter.disconnect());

  const result = await service.apply({
    headers: false,
  });

  assert.equal(result.success, false);
  assert.equal(service.getState().status, "error");
  assert.equal(
    getConfigurationKnowledgeSummary(service.getKnowledge()).known,
    0,
  );
  assert.equal(service.getDesiredConfiguration().headers, false);
});

test("Invalida conhecimento após falha de transporte", async (t) => {
  const { adapter, service } = await createFixture(async () => {
    throw new Error("Falha de transporte");
  });

  t.after(() => adapter.disconnect());

  const result = await service.apply({
    headers: false,
  });

  assert.equal(result.success, false);
  assert.equal(result.error, "Falha de transporte");
  assert.equal(
    getConfigurationKnowledgeSummary(service.getKnowledge()).known,
    0,
  );
});

test("Invalida conhecimento após aplicação parcial", async (t) => {
  const { adapter, service, commands } = await createFixture();

  t.after(() => adapter.disconnect());

  adapter.injectFault({
    command: "ATS0",
    type: "invalid-response",
  });

  const result = await service.apply({
    headers: false,
    spaces: false,
  });

  assert.equal(result.success, false);
  assert.deepEqual(commands, ["ATH0", "ATS0"]);
  assert.equal(result.commands[0].success, true);
  assert.equal(result.commands[1].success, false);
  assert.equal(adapter.getConfiguration().headers, false);
  assert.equal(adapter.getConfiguration().spaces, true);
  assert.equal(
    getConfigurationKnowledgeSummary(service.getKnowledge()).known,
    0,
  );
});

test("Bloqueia restauração após perda de conhecimento", async (t) => {
  const { adapter, service, commands } = await createFixture(async () => "?");

  t.after(() => adapter.disconnect());

  await service.apply({
    headers: false,
  });
  await assert.rejects(
    () => service.restoreDefault(),
    /não está completamente conhecida/,
  );
  assert.deepEqual(commands, ["ATH0"]);
});

test("Invalidação manual preserva configuração desejada", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  await service.apply({
    headers: false,
  });

  const desired = service.getDesiredConfiguration();

  service.invalidate("Sessão interrompida.");

  assert.deepEqual(service.getDesiredConfiguration(), desired);
  assert.equal(service.getState().configuration, null);
  assert.equal(
    getConfigurationKnowledgeSummary(service.getKnowledge()).known,
    0,
  );
});

test("Resposta atrasada não restabelece conhecimento invalidado", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  const pending = service.apply({
    headers: false,
  });

  service.invalidate("Sessão interrompida.");

  const result = await pending;

  assert.equal(result.success, false);
  assert.equal(service.getState().error, "Sessão interrompida.");
  assert.equal(
    getConfigurationKnowledgeSummary(service.getKnowledge()).known,
    0,
  );
});

test("Bloqueia aplicação concorrente", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  const pending = service.apply({
    headers: false,
  });

  try {
    await assert.rejects(
      () => service.apply({ spaces: false }),
      /configuração em andamento/,
    );
  } finally {
    await pending;
  }
});

test("Bloqueia sincronização durante aplicação", async (t) => {
  const { adapter, service } = await createFixture();

  t.after(() => adapter.disconnect());

  const pending = service.apply({
    headers: false,
  });

  try {
    assert.throws(
      () => service.synchronizeFromSimulator(adapter),
      /configuração em andamento/,
    );
  } finally {
    await pending;
  }
});

test("Mantém alterações CAN avançadas bloqueadas", async (t) => {
  const { adapter, service, commands } = await createFixture();

  t.after(() => adapter.disconnect());

  await assert.rejects(
    () =>
      service.apply({
        protocol: "6",
      }),
    /ainda não está autorizada/,
  );
  await assert.rejects(
    () =>
      service.apply({
        can: {
          transmitHeader: "7E0",
          receiveAddress: "7E8",
        },
      }),
    /ainda não está autorizada/,
  );

  assert.deepEqual(commands, []);
  assert.equal(service.getState().status, "default");
});
