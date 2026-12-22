/// <reference types="node" />

import assert from "node:assert/strict";

import { test } from "node:test";

import { createDefaultElm327Configuration } from "../constants/elm327-configuration";

import {
  isConfigurationFullyKnown,
  isKnownConfigurationValue,
  createKnownConfigurationValue,
  createUnknownConfigurationValue,
  createConfigurationTrackingState,
  getConfigurationKnowledgeValues,
  getConfigurationKnowledgeSummary,
  invalidateConfigurationKnowledge,
  createUnknownConfigurationKnowledge,
  createInitializedConfigurationKnowledge,
} from "./elm327-configuration-knowledge";

// 1. Testes dos valores individuais

test("Cria valor de configuração desconhecido", () => {
  assert.deepEqual(createUnknownConfigurationValue(), {
    status: "unknown",
    reason: null,
  });
});

test("Preserva motivo de configuração desconhecida", () => {
  assert.deepEqual(createUnknownConfigurationValue("Timeout"), {
    status: "unknown",
    reason: "Timeout",
  });
});

test("Cria valor conhecido com evidência", () => {
  assert.deepEqual(
    createKnownConfigurationValue(true, "command-acknowledged", 1000),
    {
      status: "known",
      value: true,
      evidence: "command-acknowledged",
      confirmedAt: 1000,
    },
  );
});

test("Diferencia valor null de estado desconhecido", () => {
  const known = createKnownConfigurationValue(null, "simulator-state");

  const unknown = createUnknownConfigurationValue();

  assert.equal(isKnownConfigurationValue(known), true);

  assert.equal(isKnownConfigurationValue(unknown), false);

  assert.equal(known.value, null);
});

test("Reconhece valor booleano false como conhecido", () => {
  const value = createKnownConfigurationValue(false, "command-acknowledged");

  assert.equal(isKnownConfigurationValue(value), true);

  assert.equal(value.value, false);
});

test("Protege valor conhecido contra mutação externa", () => {
  const original = {
    header: "123",
  };

  const known = createKnownConfigurationValue(original, "simulator-state");

  original.header = "456";

  assert.equal(known.value.header, "123");
});

// 2. Testes do estado inicial

test("Cria configuração completamente desconhecida", () => {
  const knowledge = createUnknownConfigurationKnowledge();

  const values = getConfigurationKnowledgeValues(knowledge);

  assert.equal(values.length, 12);

  assert.ok(values.every((value) => value.status === "unknown"));
});

test("Preserva motivo em todos os valores desconhecidos", () => {
  const knowledge = createUnknownConfigurationKnowledge(
    "Sessão não inicializada",
  );

  for (const value of getConfigurationKnowledgeValues(knowledge)) {
    assert.equal(value.status, "unknown");

    if (value.status === "unknown") {
      assert.equal(value.reason, "Sessão não inicializada");
    }
  }
});

test("Cria estado inicial com configuração desejada", () => {
  const state = createConfigurationTrackingState();

  assert.deepEqual(state.desired, createDefaultElm327Configuration());

  assert.equal(isConfigurationFullyKnown(state.knowledge), false);
});

test("Mantém configuração desejada independente", () => {
  const defaults = createDefaultElm327Configuration();

  const state = createConfigurationTrackingState(defaults);

  state.desired.can.flowControl.automatic = false;

  assert.equal(defaults.can.flowControl.automatic, true);

  assert.equal(
    createDefaultElm327Configuration().can.flowControl.automatic,
    true,
  );
});

test("Mantém estados de conhecimento independentes", () => {
  const first = createUnknownConfigurationKnowledge();

  const second = createUnknownConfigurationKnowledge();

  first.headers = createKnownConfigurationValue(true, "command-acknowledged");

  assert.equal(second.headers.status, "unknown");
});

// 3. Testes da inicialização confirmada

test("Registra configurações confirmadas na inicialização", () => {
  const knowledge = createInitializedConfigurationKnowledge(1000);

  assert.deepEqual(
    knowledge.echo,
    createKnownConfigurationValue(false, "command-acknowledged", 1000),
  );

  assert.deepEqual(
    knowledge.lineFeeds,
    createKnownConfigurationValue(false, "command-acknowledged", 1000),
  );

  assert.deepEqual(
    knowledge.headers,
    createKnownConfigurationValue(true, "command-acknowledged", 1000),
  );

  assert.deepEqual(
    knowledge.spaces,
    createKnownConfigurationValue(true, "command-acknowledged", 1000),
  );

  assert.deepEqual(
    knowledge.protocol,
    createKnownConfigurationValue("0", "command-acknowledged", 1000),
  );
});

test("Não assume configurações CAN após inicialização", () => {
  const knowledge = createInitializedConfigurationKnowledge();

  const values = [
    knowledge.can.transmitHeader,
    knowledge.can.receiveAddress,
    knowledge.can.autoFormatting,
    knowledge.can.flowControl.automatic,
    knowledge.can.flowControl.mode,
    knowledge.can.flowControl.header,
    knowledge.can.flowControl.data,
  ];

  assert.ok(values.every((value) => value.status === "unknown"));
});

test("Inicialização não representa configuração completamente conhecida", () => {
  const knowledge = createInitializedConfigurationKnowledge();

  assert.equal(isConfigurationFullyKnown(knowledge), false);
});

test("Calcula resumo após inicialização", () => {
  const knowledge = createInitializedConfigurationKnowledge();

  assert.deepEqual(getConfigurationKnowledgeSummary(knowledge), {
    total: 12,
    known: 5,
    unknown: 7,
    complete: false,
  });
});

// 4. Testes de conhecimento completo

test("Calcula resumo de configuração desconhecida", () => {
  const knowledge = createUnknownConfigurationKnowledge();

  assert.deepEqual(getConfigurationKnowledgeSummary(knowledge), {
    total: 12,
    known: 0,
    unknown: 12,
    complete: false,
  });
});

test("Reconhece configuração completamente conhecida", () => {
  const knowledge = createInitializedConfigurationKnowledge();

  const known = <T>(value: T) =>
    createKnownConfigurationValue(value, "simulator-state");

  knowledge.can = {
    transmitHeader: known(null),
    receiveAddress: known(null),
    autoFormatting: known(true),
    flowControl: {
      automatic: known(true),
      mode: known<0>(0),
      header: known(null),
      data: known(null),
    },
  };

  assert.equal(isConfigurationFullyKnown(knowledge), true);

  assert.deepEqual(getConfigurationKnowledgeSummary(knowledge), {
    total: 12,
    known: 12,
    unknown: 0,
    complete: true,
  });
});

// 5. Testes de invalidação

test("Invalida conhecimento após falha de comunicação", () => {
  const state = createConfigurationTrackingState();

  state.knowledge = createInitializedConfigurationKnowledge();

  const invalidated = invalidateConfigurationKnowledge(
    state,
    "Falha de transporte",
  );

  assert.deepEqual(getConfigurationKnowledgeSummary(invalidated.knowledge), {
    total: 12,
    known: 0,
    unknown: 12,
    complete: false,
  });
});

test("Preserva configuração desejada após invalidação", () => {
  const state = createConfigurationTrackingState();

  state.desired.headers = false;

  const invalidated = invalidateConfigurationKnowledge(state, "Timeout");

  assert.deepEqual(invalidated.desired, state.desired);

  assert.notEqual(invalidated.desired, state.desired);
});

test("Invalidação não modifica estado original", () => {
  const state = createConfigurationTrackingState();

  state.knowledge = createInitializedConfigurationKnowledge();

  const previous = structuredClone(state);

  invalidateConfigurationKnowledge(state, "Desconexão");

  assert.deepEqual(state, previous);
});

test("Registra motivo da invalidação", () => {
  const state = createConfigurationTrackingState();

  const invalidated = invalidateConfigurationKnowledge(
    state,
    "Falha durante restauração",
  );

  for (const value of getConfigurationKnowledgeValues(invalidated.knowledge)) {
    assert.deepEqual(value, {
      status: "unknown",
      reason: "Falha durante restauração",
    });
  }
});
