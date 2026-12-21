/// <reference types="node" />

import assert from "node:assert/strict";

import { test } from "node:test";

import {
  isValidIsoTpBlockSize,
  isValidIsoTpSeparationTime,
  encodeIsoTpFlowControlData,
  decodeIsoTpFlowControlData,
} from "../utils/isotp-flow-control";
import { ObdCommandPolicy } from "./ObdCommandPolicy";
import { Elm327CanCommandBuilder } from "./Elm327CanCommandBuilder";

import type {
  IsoTpFlowControlData,
  Elm327FlowControlOptions,
} from "../types/elm327-flow-control.types";
import type { Elm327CanFlowControlMode } from "../types/elm327-configuration.types";

const builder = new Elm327CanCommandBuilder();

const data: IsoTpFlowControlData = {
  flowStatus: 0,
  blockSize: 0,
  separationTime: 0,
};

test("Valida Block Size", () => {
  for (const value of [0, 1, 255]) {
    assert.equal(isValidIsoTpBlockSize(value), true);
  }

  for (const value of [-1, 256, 1.5, NaN, Infinity]) {
    assert.equal(isValidIsoTpBlockSize(value), false);
  }
});

test("Valida Separation Time em milissegundos", () => {
  for (const value of [0, 1, 10, 127]) {
    assert.equal(isValidIsoTpSeparationTime(value), true);
  }
});

test("Valida Separation Time em microssegundos", () => {
  for (let value = 0xf1; value <= 0xf9; value++) {
    assert.equal(isValidIsoTpSeparationTime(value), true);
  }
});

test("Rejeita Separation Time reservado", () => {
  for (const value of [-1, 0x80, 0xef, 0xf0, 0xfa, 0xff, 256, 1.5, NaN]) {
    assert.equal(isValidIsoTpSeparationTime(value), false);
  }
});

test("Codifica dados de Flow Control", () => {
  assert.equal(encodeIsoTpFlowControlData(data), "300000");

  assert.equal(
    encodeIsoTpFlowControlData({
      flowStatus: 0,
      blockSize: 8,
      separationTime: 10,
    }),
    "30080A",
  );

  assert.equal(
    encodeIsoTpFlowControlData({
      flowStatus: 0,
      blockSize: 255,
      separationTime: 0xf9,
    }),
    "30FFF9",
  );
});

test("Rejeita Flow Status não autorizado", () => {
  assert.throws(() =>
    encodeIsoTpFlowControlData({
      ...data,
      flowStatus: 1,
    } as unknown as IsoTpFlowControlData),
  );
});

test("Rejeita dados de Flow Control inválidos", () => {
  assert.throws(() =>
    encodeIsoTpFlowControlData({
      ...data,
      blockSize: 256,
    }),
  );

  assert.throws(() =>
    encodeIsoTpFlowControlData({
      ...data,
      separationTime: 0x80,
    }),
  );
});

test("Gera comandos de formatação automática", () => {
  assert.equal(builder.buildAutoFormatting(true).command, "ATCAF1");

  assert.equal(builder.buildAutoFormatting(false).command, "ATCAF0");
});

test("Gera comandos de Flow Control automático", () => {
  assert.equal(builder.buildAutoFlowControl(true).command, "ATCFC1");

  assert.equal(builder.buildAutoFlowControl(false).command, "ATCFC0");
});

test("Rejeita parâmetros booleanos inválidos", () => {
  assert.throws(() =>
    builder.buildAutoFormatting("true" as unknown as boolean),
  );

  assert.throws(() => builder.buildAutoFlowControl(1 as unknown as boolean));
});

test("Gera cabeçalho de Flow Control de 11 bits", () => {
  assert.equal(builder.buildFlowControlHeader("6", "123").command, "ATFCSH123");
});

test("Gera cabeçalho de Flow Control de 29 bits", () => {
  assert.equal(
    builder.buildFlowControlHeader("7", "1234").command,
    "ATFCSH00001234",
  );
});

test("Rejeita cabeçalhos de Flow Control inválidos", () => {
  assert.throws(() => builder.buildFlowControlHeader("6", "800"));

  assert.throws(() => builder.buildFlowControlHeader("7", "20000000"));
});

test("Gera comando com dados de Flow Control", () => {
  assert.equal(builder.buildFlowControlData(data).command, "ATFCSD300000");
});

test("Gera comandos de modo de Flow Control", () => {
  const modes: Elm327CanFlowControlMode[] = [0, 1, 2];

  for (const mode of modes) {
    assert.equal(builder.buildFlowControlMode(mode).command, `ATFCSM${mode}`);
  }
});

test("Rejeita modos de Flow Control inválidos", () => {
  assert.throws(() =>
    builder.buildFlowControlMode(3 as Elm327CanFlowControlMode),
  );
});

test("Gera plano de Flow Control automático", () => {
  const commands = builder.buildFlowControl("6", {
    automatic: true,
    mode: 0,
  });

  assert.deepEqual(
    commands.map(({ command }) => command),
    ["ATCFC0", "ATFCSM0", "ATCFC1"],
  );
});

test("Gera plano com Flow Control desativado", () => {
  const commands = builder.buildFlowControl("6", {
    automatic: false,
    mode: 0,
  });

  assert.deepEqual(
    commands.map(({ command }) => command),
    ["ATCFC0", "ATFCSM0"],
  );
});

test("Gera plano de Flow Control modo 1", () => {
  const commands = builder.buildFlowControl("6", {
    automatic: true,
    mode: 1,
    header: "123",
    data,
  });

  assert.deepEqual(
    commands.map(({ command }) => command),
    ["ATCFC0", "ATFCSH123", "ATFCSD300000", "ATFCSM1", "ATCFC1"],
  );
});

test("Gera plano de Flow Control modo 2", () => {
  const commands = builder.buildFlowControl("6", {
    automatic: true,
    mode: 2,
    data,
  });

  assert.deepEqual(
    commands.map(({ command }) => command),
    ["ATCFC0", "ATFCSD300000", "ATFCSM2", "ATCFC1"],
  );
});

test("Rejeita combinações inválidas de Flow Control", () => {
  const invalidOptions = [
    {
      automatic: true,
      mode: 1,
      data,
    },
    {
      automatic: true,
      mode: 2,
    },
    {
      automatic: false,
      mode: 1,
      header: "123",
      data,
    },
    {
      automatic: true,
      mode: 0,
      data,
    },
    {
      automatic: true,
      mode: 2,
      header: "123",
      data,
    },
  ];

  for (const options of invalidOptions) {
    assert.throws(() =>
      builder.buildFlowControl(
        "6",
        options as unknown as Elm327FlowControlOptions,
      ),
    );
  }
});

test("Gera configuração completa de transporte CAN", () => {
  const commands = builder.buildTransportConfiguration({
    protocol: "6",
    autoFormatting: true,

    flowControl: {
      automatic: true,
      mode: 0,
    },
  });

  assert.deepEqual(
    commands.map(({ command }) => command),
    ["ATCAF1", "ATCFC0", "ATFCSM0", "ATCFC1"],
  );
});

test("Mantém comandos de transporte bloqueados", () => {
  const policy = new ObdCommandPolicy();

  const commands = [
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
    assert.equal(policy.isAllowed(command, "read-only"), false);

    assert.equal(policy.isAllowed(command, "adapter-configuration"), false);
  }
});

test("Decodifica dados de Flow Control", () => {
  assert.deepEqual(decodeIsoTpFlowControlData("30080A"), {
    flowStatus: 0,
    blockSize: 8,
    separationTime: 10,
  });
});

test("Decodifica hexadecimal em letras minúsculas", () => {
  assert.deepEqual(decodeIsoTpFlowControlData("30fff9"), {
    flowStatus: 0,
    blockSize: 255,
    separationTime: 0xf9,
  });
});

test("Preserva dados após codificação e decodificação", () => {
  const original: IsoTpFlowControlData = {
    flowStatus: 0,
    blockSize: 16,
    separationTime: 20,
  };

  const encoded = encodeIsoTpFlowControlData(original);

  assert.deepEqual(decodeIsoTpFlowControlData(encoded), original);
});

test("Rejeita dados hexadecimais inválidos", () => {
  for (const value of [
    "",
    "30",
    "3000",
    "30000000",
    "30XX00",
    "30 00 00",
    "300000\r",
    "300000\nATI",
  ]) {
    assert.throws(() => decodeIsoTpFlowControlData(value));
  }
});

test("Rejeita PCI e Flow Status não autorizados", () => {
  for (const value of ["200000", "310000", "320000", "3F0000"]) {
    assert.throws(() => decodeIsoTpFlowControlData(value));
  }
});

test("Rejeita Separation Time reservado na decodificação", () => {
  for (const value of ["300080", "3000F0", "3000FA", "3000FF"]) {
    assert.throws(() => decodeIsoTpFlowControlData(value));
  }
});
