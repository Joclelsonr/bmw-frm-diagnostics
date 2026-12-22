/// <reference types="node" />

import assert from "node:assert/strict";

import { test } from "node:test";

import { MockCanConfiguration } from "./MockCanConfiguration";
import { Elm327ConfigurationPlanner } from "./Elm327ConfigurationPlanner";

import { createDefaultElm327Configuration } from "../constants/elm327-configuration";

import {
  createKnownConfigurationValue,
  createInitializedConfigurationKnowledge,
  createUnknownConfigurationKnowledge,
} from "../utils/elm327-configuration-knowledge";

import type { Elm327Configuration } from "../types/elm327-configuration.types";
import type { Elm327ConfigurationKnowledge } from "../types/elm327-configuration-knowledge.types";

const planner = new Elm327ConfigurationPlanner();

function createKnownConfiguration(
  configuration: Elm327Configuration = createDefaultElm327Configuration(),
): Elm327ConfigurationKnowledge {
  const known = <T>(value: T) =>
    createKnownConfigurationValue(value, "simulator-state", 1000);

  const { can } = configuration;

  return {
    echo: known(configuration.echo),
    lineFeeds: known(configuration.lineFeeds),
    headers: known(configuration.headers),
    spaces: known(configuration.spaces),
    protocol: known(configuration.protocol),
    can: {
      transmitHeader: known(can.transmitHeader),
      receiveAddress: known(can.receiveAddress),
      autoFormatting: known(can.autoFormatting),
      flowControl: {
        automatic: known(can.flowControl.automatic),
        mode: known(can.flowControl.mode),
        header: known(can.flowControl.header),
        data: known(can.flowControl.data),
      },
    },
  };
}

function createTemporaryConfiguration(): Elm327Configuration {
  const configuration = createDefaultElm327Configuration();
  configuration.protocol = "6";
  configuration.can.transmitHeader = "7E0";
  configuration.can.receiveAddress = "7E8";
  return configuration;
}

// 1. Testes de conhecimento e planejamento

test("Rejeita configuração anterior desconhecida", () => {
  assert.throws(
    () =>
      planner.buildTemporaryPlan(
        createUnknownConfigurationKnowledge(),
        createTemporaryConfiguration(),
      ),
    /não está completamente conhecida/,
  );
});

test("Rejeita configuração anterior parcialmente conhecida", () => {
  assert.throws(
    () =>
      planner.buildTemporaryPlan(
        createInitializedConfigurationKnowledge(),
        createTemporaryConfiguration(),
      ),
    /não está completamente conhecida/,
  );
});

test("Não gera comandos quando configurações são iguais", () => {
  const plan = planner.buildTemporaryPlan(
    createKnownConfiguration(),
    createDefaultElm327Configuration(),
  );

  assert.deepEqual(plan.apply.commands, []);

  assert.deepEqual(plan.restore.commands, []);
});

test("Gera comandos de formatação necessários", () => {
  const desired = createDefaultElm327Configuration();

  desired.headers = false;
  desired.spaces = false;

  const plan = planner.buildTemporaryPlan(createKnownConfiguration(), desired);

  assert.deepEqual(plan.apply.commands, ["ATH0", "ATS0"]);
  assert.deepEqual(plan.restore.commands, ["ATH1", "ATS1"]);
});

// 2. Testes de endereçamento CAN

test("Gera plano de aplicação CAN", () => {
  const plan = planner.buildTemporaryPlan(
    createKnownConfiguration(),
    createTemporaryConfiguration(),
  );

  assert.deepEqual(plan.apply.commands, [
    "ATCFC0",
    "ATSP6",
    "ATSH7E0",
    "ATCRA7E8",
    "ATCAF1",
    "ATFCSM0",
    "ATCFC1",
  ]);
});

test("Gera plano de restauração CAN", () => {
  const plan = planner.buildTemporaryPlan(
    createKnownConfiguration(),
    createTemporaryConfiguration(),
  );

  assert.deepEqual(plan.restore.commands, [
    "ATCFC0",
    "ATSP0",
    "ATCAF1",
    "ATFCSM0",
    "ATCFC1",
  ]);
});

test("Restaura configuração anterior personalizada", () => {
  const original = createTemporaryConfiguration();

  original.can.transmitHeader = "7E4";
  original.can.receiveAddress = "7EC";

  const plan = planner.buildTemporaryPlan(
    createKnownConfiguration(original),
    createTemporaryConfiguration(),
  );

  assert.deepEqual(plan.restore.commands, [
    "ATCFC0",
    "ATSP6",
    "ATSH7E4",
    "ATCRA7EC",
    "ATCAF1",
    "ATFCSM0",
    "ATCFC1",
  ]);

  assert.deepEqual(plan.restore.target, original);
});

test("Gera plano com endereçamento CAN de 29 bits", () => {
  const desired = createDefaultElm327Configuration();

  desired.protocol = "7";
  desired.can.transmitHeader = "18DA10F1";
  desired.can.receiveAddress = "18DAF110";

  const plan = planner.buildTemporaryPlan(createKnownConfiguration(), desired);

  assert.ok(plan.apply.commands.includes("ATSP7"));
  assert.ok(plan.apply.commands.includes("ATSH18DA10F1"));
  assert.ok(plan.apply.commands.includes("ATCRA18DAF110"));
});

// 3. Testes de Flow Control

test("Gera plano de Flow Control personalizado", () => {
  const desired = createTemporaryConfiguration();

  desired.can.flowControl = {
    automatic: true,
    mode: 1,
    header: "123",
    data: "30080A",
  };

  const plan = planner.buildTemporaryPlan(createKnownConfiguration(), desired);

  assert.deepEqual(plan.apply.commands, [
    "ATCFC0",
    "ATSP6",
    "ATSH7E0",
    "ATCRA7E8",
    "ATFCSH123",
    "ATFCSD30080A",
    "ATCAF1",
    "ATFCSM1",
    "ATCFC1",
  ]);
});

test("Gera plano de Flow Control modo 2", () => {
  const desired = createTemporaryConfiguration();

  desired.can.flowControl = {
    automatic: true,
    mode: 2,
    header: null,
    data: "300000",
  };

  const plan = planner.buildTemporaryPlan(createKnownConfiguration(), desired);

  assert.ok(plan.apply.commands.includes("ATFCSD300000"));
  assert.ok(plan.apply.commands.includes("ATFCSM2"));
  assert.equal(
    plan.apply.commands.some((command) => command.startsWith("ATFCSH")),
    false,
  );
});

test("Preserva Flow Control desativado no destino", () => {
  const desired = createTemporaryConfiguration();

  desired.can.flowControl.automatic = false;

  const plan = planner.buildTemporaryPlan(createKnownConfiguration(), desired);

  assert.equal(plan.apply.commands.at(-1), "ATCFC0");
  assert.equal(plan.restore.commands.at(-1), "ATCFC1");
});

test("Gera plano com formatação CAN desativada", () => {
  const desired = createTemporaryConfiguration();

  desired.can.autoFormatting = false;

  const plan = planner.buildTemporaryPlan(createKnownConfiguration(), desired);

  assert.ok(plan.apply.commands.includes("ATCAF0"));
  assert.ok(plan.restore.commands.includes("ATCAF1"));
});

// 4. Testes de configurações inválidas

test("Rejeita protocolo não CAN", () => {
  const desired = createDefaultElm327Configuration();

  desired.protocol = "3";

  assert.throws(
    () => planner.buildTemporaryPlan(createKnownConfiguration(), desired),
    /Protocolo não suportado/,
  );
});

test("Rejeita identificador CAN inválido", () => {
  const desired = createTemporaryConfiguration();

  desired.can.transmitHeader = "800";

  assert.throws(() =>
    planner.buildTemporaryPlan(createKnownConfiguration(), desired),
  );
});

test("Rejeita modo 1 sem parâmetros obrigatórios", () => {
  const desired = createTemporaryConfiguration();

  desired.can.flowControl.mode = 1;

  assert.throws(
    () => planner.buildTemporaryPlan(createKnownConfiguration(), desired),
    /Modo 1 exige/,
  );
});

test("Rejeita modo 2 sem dados", () => {
  const desired = createTemporaryConfiguration();

  desired.can.flowControl.mode = 2;

  assert.throws(
    () => planner.buildTemporaryPlan(createKnownConfiguration(), desired),
    /Modo 2 exige/,
  );
});

test("Rejeita Separation Time inválido", () => {
  const desired = createTemporaryConfiguration();

  desired.can.flowControl.data = "300080";

  assert.throws(
    () => planner.buildTemporaryPlan(createKnownConfiguration(), desired),
    /Separation Time inválido/,
  );
});

test("Rejeita configuração automática personalizada", () => {
  const desired = createDefaultElm327Configuration();

  desired.can.transmitHeader = "7E0";

  assert.throws(
    () => planner.buildTemporaryPlan(createKnownConfiguration(), desired),
    /não restaurável/,
  );
});

test("Rejeita estado anterior não restaurável", () => {
  const original = createDefaultElm327Configuration();

  original.can.receiveAddress = "7E8";

  assert.throws(
    () =>
      planner.buildTemporaryPlan(
        createKnownConfiguration(original),
        createTemporaryConfiguration(),
      ),
    /não restaurável/,
  );
});

// 5. Testes de isolamento

test("Não modifica configurações recebidas", () => {
  const knowledge = createKnownConfiguration();
  const desired = createTemporaryConfiguration();

  const previousKnowledge = structuredClone(knowledge);
  const previousDesired = structuredClone(desired);

  planner.buildTemporaryPlan(knowledge, desired);

  assert.deepEqual(knowledge, previousKnowledge);
  assert.deepEqual(desired, previousDesired);
});

test("Mantém planos independentes entre si", () => {
  const plan = planner.buildTemporaryPlan(
    createKnownConfiguration(),
    createTemporaryConfiguration(),
  );

  plan.apply.target.can.receiveAddress = "7EC";

  assert.equal(plan.temporary.can.receiveAddress, "7E8");
  assert.equal(plan.restore.source.can.receiveAddress, "7E8");
});

// Testes de integração com MockCanConfiguration

function executeCanPlan(
  simulator: MockCanConfiguration,
  commands: string[],
): void {
  for (const command of commands) {
    assert.equal(
      simulator.processCommand(command),
      "OK",
      `Falha ao executar ${command}`,
    );
  }
}

function assertCanConfiguration(
  simulator: MockCanConfiguration,
  expected: Elm327Configuration,
): void {
  const state = simulator.getState();

  assert.equal(state.selectedProtocol, expected.protocol);
  assert.deepEqual(
    {
      transmitHeader: state.transmitHeader?.hex ?? null,
      receiveAddress: state.receiveAddress?.hex ?? null,
      autoFormatting: state.autoFormatting,
      flowControl: {
        automatic: state.flowControl.automatic,
        mode: state.flowControl.mode,
        header: state.flowControl.header?.hex ?? null,
        data: state.flowControl.data,
      },
    },
    expected.can,
  );
}

// 1. Ciclo completo de aplicação e restauração

test("Aplica e restaura configuração no simulador", () => {
  const simulator = new MockCanConfiguration();

  const original = createDefaultElm327Configuration();
  const desired = createTemporaryConfiguration();

  desired.can.flowControl = {
    automatic: true,
    mode: 1,
    header: "123",
    data: "30080A",
  };

  const plan = planner.buildTemporaryPlan(
    createKnownConfiguration(original),
    desired,
  );

  executeCanPlan(simulator, plan.apply.commands);
  assertCanConfiguration(simulator, desired);
  executeCanPlan(simulator, plan.restore.commands);
  assertCanConfiguration(simulator, original);
});

// 2. Restauração de uma configuração personalizada

test("Restaura estado CAN personalizado anterior", () => {
  const simulator = new MockCanConfiguration();

  const original = createTemporaryConfiguration();

  original.can.transmitHeader = "7E4";
  original.can.receiveAddress = "7EC";
  original.can.flowControl = {
    automatic: true,
    mode: 2,
    header: null,
    data: "300005",
  };

  const setup = planner.buildTemporaryPlan(
    createKnownConfiguration(),
    original,
  );

  executeCanPlan(simulator, setup.apply.commands);
  assertCanConfiguration(simulator, original);

  const desired = createTemporaryConfiguration();
  const plan = planner.buildTemporaryPlan(
    createKnownConfiguration(original),
    desired,
  );

  executeCanPlan(simulator, plan.apply.commands);
  assertCanConfiguration(simulator, desired);
  executeCanPlan(simulator, plan.restore.commands);
  assertCanConfiguration(simulator, original);
});
