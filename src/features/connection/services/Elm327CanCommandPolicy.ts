import { MockObdAdapter } from "../adapters/MockObdAdapter";

import { ELM327_CAN_CONFIGURATION_COMMAND_PATTERNS } from "../constants/elm327-can-command-policy";

import { decodeIsoTpFlowControlData } from "../utils/isotp-flow-control";

import { isValidCanIdentifier } from "../utils/can-addressing";

import { ObdCommandPolicy } from "./ObdCommandPolicy";

import { Elm327ConfigurationPlanner } from "./Elm327ConfigurationPlanner";

import type { Elm327Configuration } from "../types/elm327-configuration.types";
import type { Elm327ConfigurationKnowledge } from "../types/elm327-configuration-knowledge.types";
import type { Elm327TemporaryConfigurationPlan } from "../types/elm327-configuration-plan.types";

export class Elm327CanCommandPolicy {
  private readonly basePolicy = new ObdCommandPolicy();
  private readonly planner = new Elm327ConfigurationPlanner();

  private assertSimulator(adapter: unknown): asserts adapter is MockObdAdapter {
    if (!(adapter instanceof MockObdAdapter)) {
      throw new Error(
        "Configuração CAN avançada disponível somente no simulador.",
      );
    }
  }

  private isValidIdentifier(identifier: string): boolean {
    if (identifier.length === 3) {
      return isValidCanIdentifier(identifier, "standard");
    }

    if (identifier.length === 8) {
      return isValidCanIdentifier(identifier, "extended");
    }

    return false;
  }

  private isValidConfigurationCommand(command: string): boolean {
    if (
      typeof command !== "string" ||
      command.length === 0 ||
      /[^A-Z0-9]/.test(command)
    ) {
      return false;
    }

    // Reutiliza as permissões de formatação.
    if (this.basePolicy.isAllowed(command, "adapter-configuration")) {
      return true;
    }

    const matchesPattern = ELM327_CAN_CONFIGURATION_COMMAND_PATTERNS.some(
      (pattern) => pattern.test(command),
    );

    if (!matchesPattern) {
      return false;
    }

    if (command.startsWith("ATSH")) {
      return this.isValidIdentifier(command.slice(4));
    }

    if (command === "ATCRA") {
      return true;
    }

    if (command.startsWith("ATCRA")) {
      return this.isValidIdentifier(command.slice(5));
    }

    if (command.startsWith("ATFCSH")) {
      return this.isValidIdentifier(command.slice(6));
    }

    if (command.startsWith("ATFCSD")) {
      try {
        decodeIsoTpFlowControlData(command.slice(6));

        return true;
      } catch {
        return false;
      }
    }

    return true;
  }

  private assertCommandSequence(commands: readonly string[]): void {
    if (!Array.isArray(commands)) {
      throw new Error("Sequência de configuração inválida.");
    }

    for (const command of commands) {
      if (!this.isValidConfigurationCommand(command)) {
        throw new Error(`Comando CAN não autorizado: ${command}`);
      }
    }
  }

  private assertMatchingSequence(
    received: readonly string[],
    expected: readonly string[],
    phase: "apply" | "restore",
  ): void {
    const matches =
      received.length === expected.length &&
      expected.every((command, index) => received[index] === command);

    if (!matches) {
      throw new Error(`Sequência de ${phase} divergente do plano esperado.`);
    }
  }

  authorizeTemporaryPlan(
    adapter: unknown,

    knowledge: Elm327ConfigurationKnowledge,

    desired: Elm327Configuration,

    candidate: Elm327TemporaryConfigurationPlan,
  ): Elm327TemporaryConfigurationPlan {
    // 1. Restringe a autorização ao simulador.
    this.assertSimulator(adapter);

    // 2. Gera novamente o plano esperado.
    const expected = this.planner.buildTemporaryPlan(knowledge, desired);

    // 3. Valida os comandos do plano apresentado.
    this.assertCommandSequence(candidate.apply.commands);

    this.assertCommandSequence(candidate.restore.commands);

    // 4. Valida os comandos gerados internamente.
    this.assertCommandSequence(expected.apply.commands);

    this.assertCommandSequence(expected.restore.commands);

    // 5. Verifica a integridade das sequências.
    this.assertMatchingSequence(
      candidate.apply.commands,
      expected.apply.commands,
      "apply",
    );

    this.assertMatchingSequence(
      candidate.restore.commands,
      expected.restore.commands,
      "restore",
    );

    // 6. Retorna exclusivamente o plano
    // reconstruído internamente.
    return expected;
  }
}
