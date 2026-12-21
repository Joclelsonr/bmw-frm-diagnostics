/// <reference types="node" />

import assert from "node:assert/strict";

import { test } from "node:test";

import { ObdCommandPolicy } from "./ObdCommandPolicy";
import { Elm327CanCommandBuilder } from "./Elm327CanCommandBuilder";

import type { CanProtocol } from "../types/can-addressing.types";

const builder = new Elm327CanCommandBuilder();

test("Gera comando de seleção de protocolo CAN", () => {
  const protocols: CanProtocol[] = ["6", "7", "8", "9"];

  for (const protocol of protocols) {
    const result = builder.buildSelectProtocol(protocol);

    assert.equal(result.command, `ATSP${protocol}`);

    assert.equal(result.type, "protocol");
  }
});

test("Rejeita protocolos não autorizados", () => {
  for (const protocol of ["0", "1", "A", "A6", "constructor"]) {
    assert.throws(() => builder.buildSelectProtocol(protocol as CanProtocol));
  }
});

test("Gera cabeçalho CAN de 11 bits", () => {
  const result = builder.buildTransmitHeader("6", "123");

  assert.equal(result.command, "ATSH123");

  assert.equal(result.type, "transmit-header");
});

test("Normaliza cabeçalho de 11 bits", () => {
  const result = builder.buildTransmitHeader("6", "a");

  assert.equal(result.command, "ATSH00A");
});

test("Gera cabeçalho CAN de 29 bits", () => {
  const result = builder.buildTransmitHeader("7", "1abcdef0");

  assert.equal(result.command, "ATSH1ABCDEF0");
});

test("Normaliza cabeçalho de 29 bits", () => {
  const result = builder.buildTransmitHeader("7", "1234");

  assert.equal(result.command, "ATSH00001234");
});

test("Respeita os limites de 11 bits", () => {
  assert.equal(builder.buildTransmitHeader("6", "7FF").command, "ATSH7FF");

  assert.throws(() => builder.buildTransmitHeader("6", "800"));
});

test("Respeita os limites de 29 bits", () => {
  assert.equal(
    builder.buildTransmitHeader("7", "1FFFFFFF").command,
    "ATSH1FFFFFFF",
  );

  assert.throws(() => builder.buildTransmitHeader("7", "20000000"));
});

test("Rejeita cabeçalhos inválidos", () => {
  for (const header of ["", "XYZ", "0x123", "12 3", "123\rATI", "123\nATZ"]) {
    assert.throws(() => builder.buildTransmitHeader("6", header));
  }
});

test("Gera plano na ordem correta", () => {
  const plan = builder.buildAddressing("6", "123");

  assert.deepEqual(
    plan.commands.map(({ command }) => command),
    ["ATSP6", "ATSH123", "ATCRA"],
  );

  assert.equal(plan.protocol, "6");

  assert.equal(plan.transmitHeader.hex, "123");

  assert.equal(plan.transmitHeader.value, 291);

  assert.equal(plan.receiveAddress, null);
});

test("Gera plano de configuração de 29 bits", () => {
  const plan = builder.buildAddressing("9", "1234");

  assert.deepEqual(
    plan.commands.map(({ command }) => command),
    ["ATSP9", "ATSH00001234", "ATCRA"],
  );

  assert.equal(plan.transmitHeader.format, "extended");

  assert.equal(plan.receiveAddress, null);
});

test("Rejeita plano com cabeçalho inválido", () => {
  assert.throws(() => builder.buildAddressing("6", "FFF"));
});

test("Mantém comandos CAN bloqueados na política atual", () => {
  const policy = new ObdCommandPolicy();

  const plan = builder.buildAddressing("6", "123");

  for (const { command } of plan.commands) {
    assert.equal(policy.isAllowed(command, "read-only"), false);

    assert.equal(policy.isAllowed(command, "adapter-configuration"), false);
  }
});

test("Gera filtro de recebimento de 11 bits", () => {
  const result = builder.buildReceiveAddress("6", "456");

  assert.equal(result.command, "ATCRA456");

  assert.equal(result.type, "receive-address");
});

test("Normaliza filtro de recebimento de 11 bits", () => {
  const result = builder.buildReceiveAddress("6", "a");

  assert.equal(result.command, "ATCRA00A");
});

test("Gera filtro de recebimento de 29 bits", () => {
  const result = builder.buildReceiveAddress("7", "1abcdef0");

  assert.equal(result.command, "ATCRA1ABCDEF0");
});

test("Normaliza filtro de recebimento de 29 bits", () => {
  const result = builder.buildReceiveAddress("7", "456");

  assert.equal(result.command, "ATCRA00000456");
});

test("Rejeita filtro fora dos limites de 11 bits", () => {
  assert.throws(() => builder.buildReceiveAddress("6", "800"));
});

test("Rejeita filtro fora dos limites de 29 bits", () => {
  assert.throws(() => builder.buildReceiveAddress("7", "20000000"));
});

test("Rejeita filtros com caracteres inválidos", () => {
  for (const address of [
    "",
    "XYZ",
    "0x456",
    "45 6",
    "456\rATI",
    "456\nATZ",
    "XXX",
  ]) {
    assert.throws(() => builder.buildReceiveAddress("6", address));
  }
});

test("Gera comando de restauração do filtro", () => {
  const result = builder.buildResetReceiveAddress();

  assert.equal(result.command, "ATCRA");

  assert.equal(result.type, "reset-receive-address");
});

test("Gera plano completo com filtro personalizado", () => {
  const plan = builder.buildAddressing("6", "123", "456");

  assert.deepEqual(
    plan.commands.map(({ command }) => command),
    ["ATSP6", "ATSH123", "ATCRA456"],
  );

  assert.deepEqual(plan.receiveAddress, {
    hex: "456",
    value: 1110,
    format: "standard",
  });
});

test("Gera plano completo de 29 bits com filtro", () => {
  const plan = builder.buildAddressing("7", "1234", "5678");

  assert.deepEqual(
    plan.commands.map(({ command }) => command),
    ["ATSP7", "ATSH00001234", "ATCRA00005678"],
  );

  assert.equal(plan.receiveAddress?.format, "extended");
});

test("Rejeita plano com filtro incompatível", () => {
  assert.throws(() => builder.buildAddressing("6", "123", "800"));
});

test("Gera restauração explícita com filtro nulo", () => {
  const plan = builder.buildAddressing("6", "123", null);

  assert.equal(plan.receiveAddress, null);

  assert.equal(plan.commands.at(-1)?.command, "ATCRA");

  assert.equal(plan.commands.at(-1)?.type, "reset-receive-address");
});

test("Mantém comandos de filtro bloqueados pela política", () => {
  const policy = new ObdCommandPolicy();

  const commands = [
    builder.buildReceiveAddress("6", "456"),
    builder.buildReceiveAddress("7", "456"),
    builder.buildResetReceiveAddress(),
  ];

  for (const { command } of commands) {
    assert.equal(policy.isAllowed(command, "read-only"), false);

    assert.equal(policy.isAllowed(command, "adapter-configuration"), false);
  }
});
