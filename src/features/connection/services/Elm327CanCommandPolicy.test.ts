/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { MockObdAdapter } from "../adapters/MockObdAdapter";

import { Elm327CanCommandPolicy } from "./Elm327CanCommandPolicy";

import { Elm327ConfigurationPlanner } from "./Elm327ConfigurationPlanner";

import { ObdCommandPolicy } from "./ObdCommandPolicy";

import { createDefaultElm327Configuration } from "../constants/elm327-configuration";

import {
  createKnownConfigurationValue,
  createInitializedConfigurationKnowledge,
} from "../utils/elm327-configuration-knowledge";

import type { Elm327Configuration } from "../types/elm327-configuration.types";

import type { Elm327ConfigurationKnowledge } from "../types/elm327-configuration-knowledge.types";

const policy = new Elm327CanCommandPolicy();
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

function createFixture() {
  const adapter = new MockObdAdapter();

  const knowledge = createKnownConfiguration();

  const desired = createDefaultElm327Configuration();

  desired.protocol = "6";
  desired.can.transmitHeader = "7E0";
  desired.can.receiveAddress = "7E8";

  const candidate = planner.buildTemporaryPlan(knowledge, desired);

  return {
    adapter,
    knowledge,
    desired,
    candidate,
  };
}

// Testes de autorização

test("Autoriza plano CAN válido no simulador", () => {
  const fixture = createFixture();

  const authorized = policy.authorizeTemporaryPlan(
    fixture.adapter,
    fixture.knowledge,
    fixture.desired,
    fixture.candidate,
  );

  assert.deepEqual(authorized, fixture.candidate);
});

test("Rejeita adaptador que não seja o simulador", () => {
  const fixture = createFixture();

  assert.throws(
    () =>
      policy.authorizeTemporaryPlan(
        {},
        fixture.knowledge,
        fixture.desired,
        fixture.candidate,
      ),
    /somente no simulador/,
  );
});

test("Rejeita objeto que apenas declara modo mock", () => {
  const fixture = createFixture();

  assert.throws(
    () =>
      policy.authorizeTemporaryPlan(
        { mode: "mock" },
        fixture.knowledge,
        fixture.desired,
        fixture.candidate,
      ),
    /somente no simulador/,
  );
});

test("Rejeita adaptador ausente", () => {
  const fixture = createFixture();

  assert.throws(
    () =>
      policy.authorizeTemporaryPlan(
        null,
        fixture.knowledge,
        fixture.desired,
        fixture.candidate,
      ),
    /somente no simulador/,
  );
});

test("Rejeita configuração parcialmente conhecida", () => {
  const fixture = createFixture();

  assert.throws(
    () =>
      policy.authorizeTemporaryPlan(
        fixture.adapter,
        createInitializedConfigurationKnowledge(),
        fixture.desired,
        fixture.candidate,
      ),
    /não está completamente conhecida/,
  );
});

// Testes de comandos proibidos

const forbiddenCommands = [
  "ATZ",
  "ATWS",
  "ATD",
  "ATI",
  "010C",
  "04",
  "ATSP3",
  "ATSH800",
  "ATSHFFFFFFFF",
  "ATCRAFFF",
  "ATFCSH800",
  "ATFCSD310000",
  "ATFCSD300080",
  "ATFCSM3",
  "ATCAF2",
  "ATCFC2",
  "atsp6",
  "AT SP 6",
  "ATSP6\rATZ",
  "ATSP6\n010C",
  "ATSP6\n",
  "",
];

for (const command of forbiddenCommands) {
  test(`Rejeita comando proibido: ${JSON.stringify(command)}`, () => {
    const fixture = createFixture();

    fixture.candidate.apply.commands.push(command);

    assert.throws(
      () =>
        policy.authorizeTemporaryPlan(
          fixture.adapter,
          fixture.knowledge,
          fixture.desired,
          fixture.candidate,
        ),
      /Comando CAN não autorizado/,
    );
  });
}

// Testes de integridade dos planos

test("Rejeita comando válido adicional no plano", () => {
  const fixture = createFixture();

  fixture.candidate.apply.commands.push("ATCAF1");

  assert.throws(
    () =>
      policy.authorizeTemporaryPlan(
        fixture.adapter,
        fixture.knowledge,
        fixture.desired,
        fixture.candidate,
      ),
    /Sequência de apply divergente/,
  );
});

// Comando removido

test("Rejeita plano com comando removido", () => {
  const fixture = createFixture();

  fixture.candidate.apply.commands.shift();

  assert.throws(
    () =>
      policy.authorizeTemporaryPlan(
        fixture.adapter,
        fixture.knowledge,
        fixture.desired,
        fixture.candidate,
      ),
    /Sequência de apply divergente/,
  );
});

// Comandos fora de ordem

test("Rejeita plano com comandos fora de ordem", () => {
  const fixture = createFixture();

  fixture.candidate.apply.commands.reverse();

  assert.throws(
    () =>
      policy.authorizeTemporaryPlan(
        fixture.adapter,
        fixture.knowledge,
        fixture.desired,
        fixture.candidate,
      ),
    /Sequência de apply divergente/,
  );
});

// Comando substituído

test("Rejeita substituição de cabeçalho CAN", () => {
  const fixture = createFixture();

  fixture.candidate.apply.commands = fixture.candidate.apply.commands.map(
    (command) => (command === "ATSH7E0" ? "ATSH7E4" : command),
  );

  assert.throws(
    () =>
      policy.authorizeTemporaryPlan(
        fixture.adapter,
        fixture.knowledge,
        fixture.desired,
        fixture.candidate,
      ),
    /Sequência de apply divergente/,
  );
});

// Plano de restauração alterado

test("Rejeita plano de restauração incompleto", () => {
  const fixture = createFixture();

  fixture.candidate.restore.commands.pop();

  assert.throws(
    () =>
      policy.authorizeTemporaryPlan(
        fixture.adapter,
        fixture.knowledge,
        fixture.desired,
        fixture.candidate,
      ),
    /Sequência de restore divergente/,
  );
});

test("Rejeita comando proibido na restauração", () => {
  const fixture = createFixture();

  fixture.candidate.restore.commands.push("ATZ");

  assert.throws(
    () =>
      policy.authorizeTemporaryPlan(
        fixture.adapter,
        fixture.knowledge,
        fixture.desired,
        fixture.candidate,
      ),
    /Comando CAN não autorizado/,
  );
});

// Testes de isolamento

test("Reconstrói metadados do plano internamente", () => {
  const fixture = createFixture();

  fixture.candidate.original.protocol = "9";
  fixture.candidate.apply.target.can.receiveAddress = "7EC";
  fixture.candidate.restore.target.can.transmitHeader = "123";

  const authorized = policy.authorizeTemporaryPlan(
    fixture.adapter,
    fixture.knowledge,
    fixture.desired,
    fixture.candidate,
  );

  assert.equal(authorized.original.protocol, "0");
  assert.equal(authorized.apply.target.can.receiveAddress, "7E8");
  assert.equal(authorized.restore.target.can.transmitHeader, null);
});

// Independência do plano autorizado

test("Plano autorizado não compartilha comandos com candidato", () => {
  const fixture = createFixture();

  const authorized = policy.authorizeTemporaryPlan(
    fixture.adapter,
    fixture.knowledge,
    fixture.desired,
    fixture.candidate,
  );

  const previous = structuredClone(authorized);

  fixture.candidate.apply.commands.push("ATZ");
  fixture.candidate.restore.commands.length = 0;

  assert.deepEqual(authorized, previous);
});

// Autorização sem efeitos colaterais

test("Autorização não modifica estado do adaptador", () => {
  const fixture = createFixture();

  const previous = fixture.adapter.getCanConfiguration();

  policy.authorizeTemporaryPlan(
    fixture.adapter,
    fixture.knowledge,
    fixture.desired,
    fixture.candidate,
  );

  assert.deepEqual(fixture.adapter.getCanConfiguration(), previous);
});

// Testes de configurações suportadas

test("Autoriza plano vazio quando não existem alterações", () => {
  const adapter = new MockObdAdapter();

  const knowledge = createKnownConfiguration();
  const desired = createDefaultElm327Configuration();
  const candidate = planner.buildTemporaryPlan(knowledge, desired);
  const authorized = policy.authorizeTemporaryPlan(
    adapter,
    knowledge,
    desired,
    candidate,
  );

  assert.deepEqual(authorized.apply.commands, []);
  assert.deepEqual(authorized.restore.commands, []);
});

// Flow Control personalizado

test("Autoriza plano com Flow Control personalizado", () => {
  const fixture = createFixture();

  fixture.desired.can.flowControl = {
    automatic: true,
    mode: 1,
    header: "123",
    data: "30080A",
  };

  const candidate = planner.buildTemporaryPlan(
    fixture.knowledge,
    fixture.desired,
  );

  const authorized = policy.authorizeTemporaryPlan(
    fixture.adapter,
    fixture.knowledge,
    fixture.desired,
    candidate,
  );

  assert.ok(authorized.apply.commands.includes("ATFCSH123"));
  assert.ok(authorized.apply.commands.includes("ATFCSD30080A"));
  assert.ok(authorized.apply.commands.includes("ATFCSM1"));
});

// Endereçamento CAN de 29 bits

test("Autoriza plano CAN de 29 bits no simulador", () => {
  const fixture = createFixture();

  fixture.desired.protocol = "7";
  fixture.desired.can.transmitHeader = "18DA10F1";
  fixture.desired.can.receiveAddress = "18DAF110";

  const candidate = planner.buildTemporaryPlan(
    fixture.knowledge,
    fixture.desired,
  );

  const authorized = policy.authorizeTemporaryPlan(
    fixture.adapter,
    fixture.knowledge,
    fixture.desired,
    candidate,
  );

  assert.ok(authorized.apply.commands.includes("ATSH18DA10F1"));
  assert.ok(authorized.apply.commands.includes("ATCRA18DAF110"));
});

// Configurações de formatação

test("Autoriza comandos de formatação dentro do plano", () => {
  const fixture = createFixture();

  fixture.desired.headers = false;
  fixture.desired.spaces = false;

  const candidate = planner.buildTemporaryPlan(
    fixture.knowledge,
    fixture.desired,
  );

  const authorized = policy.authorizeTemporaryPlan(
    fixture.adapter,
    fixture.knowledge,
    fixture.desired,
    candidate,
  );

  assert.deepEqual(authorized.apply.commands.slice(0, 2), ["ATH0", "ATS0"]);
  assert.deepEqual(authorized.restore.commands.slice(0, 2), ["ATH1", "ATS1"]);
});

// Testes de regressão do ObdCommandPolicy

test("Mantém comandos CAN bloqueados nos escopos existentes", () => {
  const basePolicy = new ObdCommandPolicy();

  const commands = [
    "ATSP0",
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
    assert.equal(basePolicy.isAllowed(command, "read-only"), false, command);

    assert.equal(
      basePolicy.isAllowed(command, "adapter-configuration"),
      false,
      command,
    );
  }
});

test("Preserva permissões de leitura existentes", () => {
  const basePolicy = new ObdCommandPolicy();

  for (const command of ["ATI", "ATRV", "ATDP", "ATDPN", "010C", "0902"]) {
    assert.equal(basePolicy.isAllowed(command, "read-only"), true, command);
  }
});

test("Preserva permissões de formatação existentes", () => {
  const basePolicy = new ObdCommandPolicy();

  for (const command of [
    "ATE0",
    "ATE1",
    "ATL0",
    "ATL1",
    "ATH0",
    "ATH1",
    "ATS0",
    "ATS1",
  ]) {
    assert.equal(
      basePolicy.isAllowed(command, "adapter-configuration"),
      true,
      command,
    );

    assert.equal(basePolicy.isAllowed(command, "read-only"), false, command);
  }
});
