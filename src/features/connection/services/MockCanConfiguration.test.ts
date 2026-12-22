/// <reference types="node" />

import assert from "node:assert/strict";

import { test } from "node:test";

import { MockCanConfiguration } from "./MockCanConfiguration";
import { Elm327CanCommandBuilder } from "./Elm327CanCommandBuilder";
import { createDefaultMockCanConfiguration } from "../constants/mock-can-configuration";

function createTransportConfiguration(
  protocol: "6" | "7" | "8" | "9" = "6",
): MockCanConfiguration {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.processCommand(`ATSP${protocol}`), "OK");

  return configuration;
}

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

test("Processa seleção automática de protocolo", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.processCommand("ATSP0"), "OK");

  assert.equal(configuration.getSelectedProtocol(), "0");

  assert.equal(configuration.getActiveProtocol(), null);
});

test("Processa seleção explícita de protocolos CAN", () => {
  const configuration = new MockCanConfiguration();

  for (const protocol of ["6", "7", "8", "9"]) {
    assert.equal(configuration.processCommand(`ATSP${protocol}`), "OK");

    assert.equal(configuration.getSelectedProtocol(), protocol);

    assert.equal(configuration.getActiveProtocol(), null);
  }
});

test("Rejeita protocolos não suportados", () => {
  const configuration = new MockCanConfiguration();

  const previous = configuration.getState();

  for (const command of [
    "ATSP",
    "ATSP1",
    "ATSP5",
    "ATSPA",
    "ATSPA6",
    "ATSP10",
  ]) {
    assert.equal(configuration.processCommand(command), "?");

    assert.deepEqual(configuration.getState(), previous);
  }
});

test("Resolve protocolo explicitamente selecionado", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP7");

  assert.equal(configuration.resolveProtocol(), "7");

  assert.equal(configuration.getActiveProtocol(), "7");
});

test("Configura cabeçalho de transmissão de 11 bits", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP6");

  assert.equal(configuration.processCommand("ATSH123"), "OK");

  assert.deepEqual(configuration.getState().transmitHeader, {
    hex: "123",
    value: 291,
    format: "standard",
  });
});

test("Configura cabeçalho de transmissão de 29 bits", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP7");

  assert.equal(configuration.processCommand("ATSH00001234"), "OK");

  assert.deepEqual(configuration.getState().transmitHeader, {
    hex: "00001234",
    value: 4660,
    format: "extended",
  });
});

test("Normaliza cabeçalho de transmissão", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP6");

  assert.equal(configuration.processCommand("at sh a"), "OK");

  assert.equal(configuration.getState().transmitHeader?.hex, "00A");
});

test("Rejeita cabeçalho incompatível com o protocolo", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP6");

  configuration.processCommand("ATSH123");

  const previous = configuration.getState();

  for (const command of [
    "ATSH",
    "ATSH800",
    "ATSHFFF",
    "ATSH00001234",
    "ATSHXYZ",
  ]) {
    assert.equal(configuration.processCommand(command), "?");

    assert.deepEqual(configuration.getState(), previous);
  }
});

test("Rejeita cabeçalho sem protocolo determinado", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.processCommand("ATSH123"), "?");

  assert.equal(configuration.getState().transmitHeader, null);

  assert.equal(configuration.getActiveProtocol(), null);
});

test("Permite cabeçalho após resolução automática", () => {
  const configuration = new MockCanConfiguration();

  configuration.resolveProtocol();

  assert.equal(configuration.processCommand("ATSH123"), "OK");

  assert.equal(configuration.getState().transmitHeader?.hex, "123");
});

test("Configura filtro de recebimento de 11 bits", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP6");

  assert.equal(configuration.processCommand("ATCRA456"), "OK");

  assert.deepEqual(configuration.getState().receiveAddress, {
    hex: "456",
    value: 1110,
    format: "standard",
  });
});

test("Configura filtro de recebimento de 29 bits", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP7");

  assert.equal(configuration.processCommand("ATCRA00005678"), "OK");

  assert.equal(configuration.getState().receiveAddress?.hex, "00005678");
});

test("Rejeita filtro sem protocolo determinado", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.processCommand("ATCRA456"), "?");

  assert.equal(configuration.getState().receiveAddress, null);
});

test("Rejeita filtro inválido sem alterar estado", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP6");

  configuration.processCommand("ATCRA456");

  const previous = configuration.getState();

  for (const command of ["ATCRA800", "ATCRAFFF", "ATCRAXYZ"]) {
    assert.equal(configuration.processCommand(command), "?");

    assert.deepEqual(configuration.getState(), previous);
  }
});

test("Restaura filtro padrão de recebimento", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP6");

  configuration.processCommand("ATSH123");

  configuration.processCommand("ATCRA456");

  assert.equal(configuration.processCommand("ATCRA"), "OK");

  const state = configuration.getState();

  assert.equal(state.receiveAddress, null);

  assert.equal(state.transmitHeader?.hex, "123");
});

test("Limpa endereçamento ao selecionar outro protocolo", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP6");

  configuration.resolveProtocol();

  configuration.processCommand("ATSH123");

  configuration.processCommand("ATCRA456");

  assert.equal(configuration.processCommand("ATSP7"), "OK");

  const state = configuration.getState();

  assert.equal(state.selectedProtocol, "7");

  assert.equal(state.activeProtocol, null);

  assert.equal(state.transmitHeader, null);

  assert.equal(state.receiveAddress, null);
});

test("Restaura seleção automática e limpa endereçamento", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP6");

  configuration.resolveProtocol();

  configuration.processCommand("ATSH123");

  configuration.processCommand("ATCRA456");

  assert.equal(configuration.processCommand("ATSP0"), "OK");

  const state = configuration.getState();

  assert.equal(state.selectedProtocol, "0");

  assert.equal(state.activeProtocol, null);

  assert.equal(state.transmitHeader, null);

  assert.equal(state.receiveAddress, null);
});

test("Reset restaura configuração CAN modificada", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP7");

  configuration.resolveProtocol();

  configuration.processCommand("ATSH00001234");

  configuration.processCommand("ATCRA00005678");

  configuration.reset();

  assert.deepEqual(
    configuration.getState(),
    createDefaultMockCanConfiguration(),
  );
});

test("Processa consulta ATDP", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.processCommand("ATDP"), "AUTO");

  configuration.resolveProtocol();

  assert.equal(
    configuration.processCommand("ATDP"),
    "AUTO, ISO 15765-4 (CAN 11/500)",
  );

  configuration.processCommand("ATSP7");

  assert.equal(
    configuration.processCommand("ATDP"),
    "ISO 15765-4 (CAN 29/500)",
  );
});

test("Processa consulta ATDPN", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.processCommand("ATDPN"), "0");

  configuration.resolveProtocol();

  assert.equal(configuration.processCommand("ATDPN"), "A6");

  configuration.processCommand("ATSP8");

  assert.equal(configuration.processCommand("ATDPN"), "8");
});

test("Retorna null para comandos não tratados", () => {
  const configuration = new MockCanConfiguration();

  const previous = configuration.getState();

  for (const command of [
    "ATI",
    "ATRV",
    "ATZ",
    "ATE0",
    "ATH1",
    "0100",
    "010C",
  ]) {
    assert.equal(configuration.processCommand(command), null);
  }

  assert.deepEqual(configuration.getState(), previous);
});

test("Rejeita caracteres de controle e comandos encadeados", () => {
  const configuration = new MockCanConfiguration();

  const previous = configuration.getState();

  for (const command of [
    "",
    " ",
    "ATSP6\rATSH123",
    "ATSP6\nATCRA456",
    "ATSP6\r",
    "ATSH123\t",
    "ATSP6;ATSH123",
  ]) {
    assert.equal(configuration.processCommand(command), "?");

    assert.deepEqual(configuration.getState(), previous);
  }
});

test("Processa plano de endereçamento gerado pelo builder", () => {
  const configuration = new MockCanConfiguration();

  const builder = new Elm327CanCommandBuilder();

  const plan = builder.buildAddressing("6", "123", "456");

  for (const { command } of plan.commands) {
    assert.equal(configuration.processCommand(command), "OK");
  }

  const state = configuration.getState();

  assert.equal(state.selectedProtocol, plan.protocol);

  assert.deepEqual(state.transmitHeader, plan.transmitHeader);

  assert.deepEqual(state.receiveAddress, plan.receiveAddress);
});

test("Processa plano de endereçamento de 29 bits", () => {
  const configuration = new MockCanConfiguration();

  const builder = new Elm327CanCommandBuilder();

  const plan = builder.buildAddressing("7", "1234", "5678");

  for (const { command } of plan.commands) {
    assert.equal(configuration.processCommand(command), "OK");
  }

  const state = configuration.getState();

  assert.equal(state.selectedProtocol, "7");

  assert.deepEqual(state.transmitHeader, plan.transmitHeader);

  assert.deepEqual(state.receiveAddress, plan.receiveAddress);
});

test("Processa plano com restauração do filtro padrão", () => {
  const configuration = new MockCanConfiguration();

  const builder = new Elm327CanCommandBuilder();

  configuration.processCommand("ATSP6");

  configuration.processCommand("ATCRA456");

  const plan = builder.buildAddressing("6", "123", null);

  for (const { command } of plan.commands) {
    assert.equal(configuration.processCommand(command), "OK");
  }

  assert.equal(configuration.getState().receiveAddress, null);

  assert.equal(configuration.getState().transmitHeader?.hex, "123");
});

test("Configura formatação automática CAN", () => {
  const configuration = createTransportConfiguration();

  assert.equal(configuration.processCommand("ATCAF0"), "OK");

  assert.equal(configuration.getState().autoFormatting, false);

  assert.equal(configuration.processCommand("ATCAF1"), "OK");

  assert.equal(configuration.getState().autoFormatting, true);
});

test("Rejeita formatação automática inválida", () => {
  const configuration = createTransportConfiguration();

  const previous = configuration.getState();

  for (const command of ["ATCAF", "ATCAF2", "ATCAF10"]) {
    assert.equal(configuration.processCommand(command), "?");

    assert.deepEqual(configuration.getState(), previous);
  }
});

test("Configura Flow Control automático", () => {
  const configuration = createTransportConfiguration();

  assert.equal(configuration.processCommand("ATCFC0"), "OK");

  assert.equal(configuration.getState().flowControl.automatic, false);

  assert.equal(configuration.processCommand("ATCFC1"), "OK");

  assert.equal(configuration.getState().flowControl.automatic, true);
});

test("Rejeita valores inválidos de Flow Control automático", () => {
  const configuration = createTransportConfiguration();

  const previous = configuration.getState();

  for (const command of ["ATCFC", "ATCFC2", "ATCFC10"]) {
    assert.equal(configuration.processCommand(command), "?");

    assert.deepEqual(configuration.getState(), previous);
  }
});

test("Configura cabeçalho FC de 11 bits", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  assert.equal(configuration.processCommand("ATFCSH123"), "OK");

  assert.deepEqual(configuration.getState().flowControl.header, {
    hex: "123",
    value: 291,
    format: "standard",
  });
});

test("Configura cabeçalho FC de 29 bits", () => {
  const configuration = createTransportConfiguration("7");

  configuration.processCommand("ATCFC0");

  assert.equal(configuration.processCommand("ATFCSH00001234"), "OK");

  assert.equal(configuration.getState().flowControl.header?.hex, "00001234");
});

test("Rejeita cabeçalho FC incompatível", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  const previous = configuration.getState();

  for (const command of [
    "ATFCSH",
    "ATFCSH800",
    "ATFCSHXYZ",
    "ATFCSH00001234",
  ]) {
    assert.equal(configuration.processCommand(command), "?");

    assert.deepEqual(configuration.getState(), previous);
  }
});

test("Rejeita cabeçalho FC sem protocolo determinado", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATCFC0");

  assert.equal(configuration.processCommand("ATFCSH123"), "?");

  assert.equal(configuration.getState().flowControl.header, null);
});

test("Configura e normaliza dados FC", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  assert.equal(configuration.processCommand("at fcsd 30 08 0a"), "OK");

  assert.equal(configuration.getState().flowControl.data, "30080A");
});

test("Rejeita dados FC inválidos sem alterar estado", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  configuration.processCommand("ATFCSD300000");

  const previous = configuration.getState();

  for (const command of [
    "ATFCSD",
    "ATFCSD3000",
    "ATFCSD310000",
    "ATFCSD300080",
    "ATFCSD30000000",
  ]) {
    assert.equal(configuration.processCommand(command), "?");

    assert.deepEqual(configuration.getState(), previous);
  }
});

test("Bloqueia alterações personalizadas com Flow Control ativo", () => {
  const configuration = createTransportConfiguration();

  const previous = configuration.getState();

  for (const command of [
    "ATFCSH123",
    "ATFCSD300000",
    "ATFCSM0",
    "ATFCSM1",
    "ATFCSM2",
  ]) {
    assert.equal(configuration.processCommand(command), "?");

    assert.deepEqual(configuration.getState(), previous);
  }
});

test("Seleciona modo 0 sem parâmetros personalizados", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  assert.equal(configuration.processCommand("ATFCSM0"), "OK");

  assert.equal(configuration.processCommand("ATCFC1"), "OK");

  assert.equal(configuration.getState().flowControl.mode, 0);
});

test("Rejeita modo 1 sem parâmetros obrigatórios", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  assert.equal(configuration.processCommand("ATFCSM1"), "?");

  configuration.processCommand("ATFCSH123");

  assert.equal(configuration.processCommand("ATFCSM1"), "?");

  assert.equal(configuration.getState().flowControl.mode, 0);
});

test("Seleciona modo 1 com parâmetros completos", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  configuration.processCommand("ATFCSH123");

  configuration.processCommand("ATFCSD300000");

  assert.equal(configuration.processCommand("ATFCSM1"), "OK");

  assert.equal(configuration.processCommand("ATCFC1"), "OK");

  assert.equal(configuration.getState().flowControl.mode, 1);

  assert.equal(configuration.getState().flowControl.automatic, true);
});

test("Rejeita modo 2 sem dados personalizados", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  assert.equal(configuration.processCommand("ATFCSM2"), "?");
});

test("Seleciona modo 2 sem cabeçalho personalizado", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  configuration.processCommand("ATFCSD300000");

  assert.equal(configuration.processCommand("ATFCSM2"), "OK");

  assert.equal(configuration.processCommand("ATCFC1"), "OK");

  const state = configuration.getState();

  assert.equal(state.flowControl.mode, 2);

  assert.equal(state.flowControl.header, null);

  assert.equal(state.flowControl.automatic, true);
});

test("Rejeita modos de Flow Control inválidos", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  const previous = configuration.getState();

  for (const command of ["ATFCSM", "ATFCSM3", "ATFCSM10"]) {
    assert.equal(configuration.processCommand(command), "?");

    assert.deepEqual(configuration.getState(), previous);
  }
});

test("Processa plano de transporte automático", () => {
  const configuration = createTransportConfiguration();

  const builder = new Elm327CanCommandBuilder();

  const commands = builder.buildTransportConfiguration({
    protocol: "6",
    autoFormatting: true,
    flowControl: {
      automatic: true,
      mode: 0,
    },
  });

  for (const { command } of commands) {
    assert.equal(configuration.processCommand(command), "OK", command);
  }

  assert.equal(configuration.getState().flowControl.mode, 0);

  assert.equal(configuration.getState().flowControl.automatic, true);
});

test("Processa plano personalizado modo 1", () => {
  const configuration = createTransportConfiguration();

  const builder = new Elm327CanCommandBuilder();

  const commands = builder.buildTransportConfiguration({
    protocol: "6",
    autoFormatting: false,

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
    assert.equal(configuration.processCommand(command), "OK", command);
  }

  const state = configuration.getState();

  assert.equal(state.autoFormatting, false);

  assert.equal(state.flowControl.mode, 1);

  assert.equal(state.flowControl.automatic, true);

  assert.equal(state.flowControl.header?.hex, "123");

  assert.equal(state.flowControl.data, "30080A");
});

test("Processa plano personalizado modo 2", () => {
  const configuration = createTransportConfiguration("7");

  const builder = new Elm327CanCommandBuilder();

  const commands = builder.buildTransportConfiguration({
    protocol: "7",
    autoFormatting: true,

    flowControl: {
      automatic: true,
      mode: 2,
      data: {
        flowStatus: 0,
        blockSize: 0,
        separationTime: 0,
      },
    },
  });

  for (const { command } of commands) {
    assert.equal(configuration.processCommand(command), "OK", command);
  }

  const state = configuration.getState();

  assert.equal(state.flowControl.mode, 2);

  assert.equal(state.flowControl.automatic, true);

  assert.equal(state.flowControl.header, null);

  assert.equal(state.flowControl.data, "300000");
});

test("Processa plano com Flow Control desativado", () => {
  const configuration = createTransportConfiguration();

  const builder = new Elm327CanCommandBuilder();

  const commands = builder.buildTransportConfiguration({
    protocol: "6",
    autoFormatting: false,

    flowControl: {
      automatic: false,
      mode: 0,
    },
  });

  for (const { command } of commands) {
    assert.equal(configuration.processCommand(command), "OK", command);
  }

  const state = configuration.getState();

  assert.equal(state.autoFormatting, false);

  assert.equal(state.flowControl.mode, 0);

  assert.equal(state.flowControl.automatic, false);
});

test("Limpa parâmetros FC ao selecionar outro protocolo", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  configuration.processCommand("ATFCSH123");

  configuration.processCommand("ATFCSD300000");

  configuration.processCommand("ATFCSM1");

  configuration.processCommand("ATCFC1");

  assert.equal(configuration.processCommand("ATSP7"), "OK");

  assert.deepEqual(configuration.getState().flowControl, {
    automatic: true,
    mode: 0,
    header: null,
    data: null,
  });
});

test("Preserva parâmetros armazenados ao retornar ao modo 0", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCFC0");

  configuration.processCommand("ATFCSH123");

  configuration.processCommand("ATFCSD300000");

  configuration.processCommand("ATFCSM1");

  assert.equal(configuration.processCommand("ATFCSM0"), "OK");

  const state = configuration.getState();

  assert.equal(state.flowControl.mode, 0);

  assert.equal(state.flowControl.header?.hex, "123");

  assert.equal(state.flowControl.data, "300000");
});

test("Reset restaura todas as configurações de transporte", () => {
  const configuration = createTransportConfiguration();

  configuration.processCommand("ATCAF0");

  configuration.processCommand("ATCFC0");

  configuration.processCommand("ATFCSH123");

  configuration.processCommand("ATFCSD300000");

  configuration.processCommand("ATFCSM1");

  configuration.reset();

  assert.deepEqual(
    configuration.getState(),
    createDefaultMockCanConfiguration(),
  );
});

test("Resolve protocolo automático do veículo virtual", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.resolveVehicleProtocol(), true);

  assert.equal(configuration.getActiveProtocol(), "6");

  assert.equal(configuration.getProtocolNumber(), "A6");
});

test("Resolve protocolo explícito compatível", () => {
  const configuration = new MockCanConfiguration();

  assert.equal(configuration.processCommand("ATSP6"), "OK");

  assert.equal(configuration.resolveVehicleProtocol(), true);

  assert.equal(configuration.getProtocolNumber(), "6");
});

test("Não estabelece comunicação com protocolo incompatível", () => {
  const configuration = new MockCanConfiguration();

  for (const protocol of ["7", "8", "9"]) {
    assert.equal(configuration.processCommand(`ATSP${protocol}`), "OK");

    assert.equal(configuration.resolveVehicleProtocol(), false);

    assert.equal(configuration.getActiveProtocol(), null);
  }
});

test("Recupera comunicação após retornar à seleção automática", () => {
  const configuration = new MockCanConfiguration();

  configuration.processCommand("ATSP7");

  assert.equal(configuration.resolveVehicleProtocol(), false);

  configuration.processCommand("ATSP0");

  assert.equal(configuration.resolveVehicleProtocol(), true);

  assert.equal(configuration.getProtocolNumber(), "A6");
});

test("Encaminha comandos de identificação não tratados", () => {
  const configuration = new MockCanConfiguration();

  const previous = configuration.getState();

  assert.equal(configuration.processCommand("AT@1"), null);

  assert.equal(configuration.processCommand("AT@2"), null);

  assert.deepEqual(configuration.getState(), previous);
});
