/// <reference types="node" />

import assert from "node:assert/strict";

import { test } from "node:test";

import { MockCanConfiguration } from "./MockCanConfiguration";
import { createDefaultMockCanConfiguration } from "../constants/mock-can-configuration";

test("Cria configuração CAN padrão", () => {
  const configuration = new MockCanConfiguration();

  assert.deepEqual(
    configuration.getState(),
    createDefaultMockCanConfiguration(),
  );
});

test("Inicia com seleção automática", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.getSelectedProtocol(), "0");
});

test("Inicia sem protocolo ativo", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.getActiveProtocol(), null);

  assert.equal(configuration.hasActiveProtocol(), false);
});

test("Resolve protocolo automático do veículo virtual", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.resolveProtocol(), "6");

  assert.equal(configuration.getActiveProtocol(), "6");

  assert.equal(configuration.hasActiveProtocol(), true);
});

test("Preserva seleção automática após resolução", () => {
  const configuration = new MockCanConfiguration();

  configuration.resolveProtocol();

  assert.equal(configuration.getSelectedProtocol(), "0");

  assert.equal(configuration.getActiveProtocol(), "6");
});

test("Resolve protocolo de maneira idempotente", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.resolveProtocol(), "6");

  const previous = configuration.getState();

  assert.equal(configuration.resolveProtocol(), "6");

  assert.deepEqual(configuration.getState(), previous);
});

test("Retorna descrição antes da resolução", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.getProtocolDescription(), "AUTO");
});

test("Retorna descrição após resolução", () => {
  const configuration = new MockCanConfiguration();

  configuration.resolveProtocol();

  assert.equal(
    configuration.getProtocolDescription(),
    "AUTO, ISO 15765-4 (CAN 11/500)",
  );
});

test("Retorna número antes da resolução", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.getProtocolNumber(), "0");
});

test("Retorna número após resolução", () => {
  const configuration = new MockCanConfiguration();

  configuration.resolveProtocol();

  assert.equal(configuration.getProtocolNumber(), "A6");
});

test("Restaura estado padrão após reset", () => {
  const configuration = new MockCanConfiguration();

  configuration.resolveProtocol();

  configuration.reset();

  assert.deepEqual(
    configuration.getState(),
    createDefaultMockCanConfiguration(),
  );

  assert.equal(configuration.hasActiveProtocol(), false);
});

test("Protege estado interno contra alterações externas", () => {
  const configuration = new MockCanConfiguration();

  const snapshot = configuration.getState();

  snapshot.selectedProtocol = "7";

  snapshot.activeProtocol = "7";

  snapshot.autoFormatting = false;

  snapshot.flowControl.automatic = false;

  assert.deepEqual(
    configuration.getState(),
    createDefaultMockCanConfiguration(),
  );
});

test("Mantém instâncias independentes", () => {
  const first = new MockCanConfiguration();

  const second = new MockCanConfiguration();

  first.resolveProtocol();

  assert.equal(first.getActiveProtocol(), "6");

  assert.equal(second.getActiveProtocol(), null);
});

test("Consultas não resolvem o protocolo automaticamente", () => {
  const configuration = new MockCanConfiguration();

  configuration.getProtocolDescription();

  configuration.getProtocolNumber();

  configuration.getState();

  assert.equal(configuration.hasActiveProtocol(), false);
});
