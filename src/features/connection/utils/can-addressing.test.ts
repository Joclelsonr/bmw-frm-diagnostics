/// <reference types="node" />

import assert from "node:assert/strict";

import { test } from "node:test";

import {
  isCanProtocol,
  createCanAddressing,
  createCanIdentifier,
  isValidCanIdentifier,
  normalizeCanIdentifier,
} from "./can-addressing";

test("Normaliza identificadores de 11 bits", () => {
  assert.equal(normalizeCanIdentifier("7e8", "standard"), "7E8");

  assert.equal(normalizeCanIdentifier("a", "standard"), "00A");
});

test("Valida limites de 11 bits", () => {
  assert.equal(isValidCanIdentifier("000", "standard"), true);

  assert.equal(isValidCanIdentifier("7FF", "standard"), true);

  assert.equal(isValidCanIdentifier("800", "standard"), false);

  assert.equal(isValidCanIdentifier("FFF", "standard"), false);
});

test("Normaliza identificadores de 29 bits", () => {
  assert.equal(normalizeCanIdentifier("1abc", "extended"), "00001ABC");
});

test("Valida limites de 29 bits", () => {
  assert.equal(isValidCanIdentifier("00000000", "extended"), true);

  assert.equal(isValidCanIdentifier("1FFFFFFF", "extended"), true);

  assert.equal(isValidCanIdentifier("20000000", "extended"), false);

  assert.equal(isValidCanIdentifier("FFFFFFFF", "extended"), false);
});

test("Rejeita caracteres inválidos", () => {
  for (const value of ["", " ", "XYZ", "-1", "0x7E8", "7 E8", "7E8\rATI"]) {
    assert.equal(isValidCanIdentifier(value, "standard"), false);
  }
});

test("Rejeita identificadores com tamanho excessivo", () => {
  assert.equal(isValidCanIdentifier("0000", "standard"), false);

  assert.equal(isValidCanIdentifier("000000000", "extended"), false);
});

test("Cria identificador normalizado", () => {
  assert.deepEqual(createCanIdentifier("7e8", "standard"), {
    hex: "7E8",
    value: 2024,
    format: "standard",
  });
});

test("Valida protocolos CAN", () => {
  for (const protocol of ["6", "7", "8", "9"]) {
    assert.equal(isCanProtocol(protocol), true);
  }

  for (const protocol of ["0", "1", "A", "A6", "constructor", 6, null]) {
    assert.equal(isCanProtocol(protocol), false);
  }
});

test("Cria endereçamento CAN de 11 bits", () => {
  const addressing = createCanAddressing("6", "123", "456");

  assert.equal(addressing.protocol, "6");

  assert.equal(addressing.transmitHeader.hex, "123");

  assert.equal(addressing.receiveAddress?.hex, "456");
});

test("Cria endereçamento CAN de 29 bits", () => {
  const addressing = createCanAddressing("7", "1234", "5678");

  assert.equal(addressing.transmitHeader.hex, "00001234");

  assert.equal(addressing.receiveAddress?.hex, "00005678");
});

test("Permite ausência de filtro personalizado", () => {
  const addressing = createCanAddressing("6", "123");

  assert.equal(addressing.receiveAddress, null);
});

test("Rejeita endereçamento incompatível", () => {
  assert.throws(() => createCanAddressing("6", "800", "456"));

  assert.throws(() => createCanAddressing("6", "123", "FFF"));
});
