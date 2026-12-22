/// <reference types="node" />

import assert from "node:assert/strict";

import { test } from "node:test";

import { filterMockCanResponse } from "./mock-can-response";
import { MockCanConfiguration } from "../services/MockCanConfiguration";

const RPM_RESPONSE = ["7E8 04 41 0C 00 00", "7EC 04 41 0C 00 00"].join("\r");

const VIN_RESPONSE = [
  "7E8 10 14 49 02 01 57 42 41",
  "7E8 21 56 4C 33 31 30 30 42",
  "7E8 22 56 4E 38 32 31 35 30",
].join("\r");

function createConfiguration(commands: string[] = []): MockCanConfiguration {
  const configuration = new MockCanConfiguration();

  for (const command of commands) {
    assert.equal(configuration.processCommand(command), "OK", command);
  }

  configuration.resolveVehicleProtocol();

  return configuration;
}

function filter(response: string, commands: string[] = []): string {
  const configuration = createConfiguration(commands);

  return filterMockCanResponse(response, configuration.getState());
}

test("Preserva resposta padrão do veículo virtual", () => {
  assert.equal(filter(RPM_RESPONSE), RPM_RESPONSE);
});

test("Preserva resposta com protocolo 6 explícito", () => {
  assert.equal(filter(RPM_RESPONSE, ["ATSP6"]), RPM_RESPONSE);
});

test("Rejeita protocolos incompatíveis com o veículo virtual", () => {
  for (const protocol of ["7", "8", "9"]) {
    assert.equal(filter(RPM_RESPONSE, [`ATSP${protocol}`]), "NO DATA");
  }
});

test("Preserva resposta com cabeçalho funcional", () => {
  assert.equal(filter(RPM_RESPONSE, ["ATSP6", "ATSH7DF"]), RPM_RESPONSE);
});

test("Filtra resposta pelo cabeçalho TX virtual", () => {
  assert.equal(
    filter(RPM_RESPONSE, ["ATSP6", "ATSH7E0"]),
    "7E8 04 41 0C 00 00",
  );

  assert.equal(
    filter(RPM_RESPONSE, ["ATSP6", "ATSH7E4"]),
    "7EC 04 41 0C 00 00",
  );
});

test("Retorna NO DATA para cabeçalho TX desconhecido", () => {
  assert.equal(filter(RPM_RESPONSE, ["ATSP6", "ATSH123"]), "NO DATA");
});

test("Filtra resposta pelo identificador RX", () => {
  assert.equal(
    filter(RPM_RESPONSE, ["ATSP6", "ATCRA7E8"]),
    "7E8 04 41 0C 00 00",
  );

  assert.equal(
    filter(RPM_RESPONSE, ["ATSP6", "ATCRA7EC"]),
    "7EC 04 41 0C 00 00",
  );
});

test("Retorna NO DATA quando nenhum quadro corresponde ao filtro", () => {
  assert.equal(filter(RPM_RESPONSE, ["ATSP6", "ATCRA456"]), "NO DATA");
});

test("Combina cabeçalho TX e filtro RX compatíveis", () => {
  assert.equal(
    filter(RPM_RESPONSE, ["ATSP6", "ATSH7E0", "ATCRA7E8"]),
    "7E8 04 41 0C 00 00",
  );
});

test("Rejeita combinação incompatível de TX e RX", () => {
  assert.equal(
    filter(RPM_RESPONSE, ["ATSP6", "ATSH7E0", "ATCRA7EC"]),
    "NO DATA",
  );
});

test("Restaura filtro padrão de recebimento", () => {
  assert.equal(
    filter(RPM_RESPONSE, ["ATSP6", "ATCRA7E8", "ATCRA"]),
    RPM_RESPONSE,
  );
});

test("Preserva mensagem segmentada com Flow Control ativo", () => {
  assert.equal(filter(VIN_RESPONSE, ["ATSP6", "ATCFC1"]), VIN_RESPONSE);
});

test("Retorna somente First Frame com Flow Control desativado", () => {
  assert.equal(
    filter(VIN_RESPONSE, ["ATSP6", "ATCFC0"]),
    "7E8 10 14 49 02 01 57 42 41",
  );
});

test("Preserva Single Frames sem Flow Control automático", () => {
  assert.equal(filter(RPM_RESPONSE, ["ATSP6", "ATCFC0"]), RPM_RESPONSE);
});

test("Retorna NO DATA para resposta vazia", () => {
  assert.equal(filter(""), "NO DATA");
});

test("Preserva estado CAN durante filtragem", () => {
  const configuration = createConfiguration(["ATSP6", "ATCRA7E8"]);

  const previous = configuration.getState();

  filterMockCanResponse(RPM_RESPONSE, configuration.getState());

  assert.deepEqual(configuration.getState(), previous);
});
