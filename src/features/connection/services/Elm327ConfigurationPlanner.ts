import {
  ELM327_FORMATTING_KEYS,
  ELM327_FORMATTING_COMMANDS,
} from "../constants/elm327-configuration";

import {
  isCanProtocol,
  createCanIdentifier,
  getCanProtocolDefinition,
} from "../utils/can-addressing";
import { Elm327CanCommandBuilder } from "./Elm327CanCommandBuilder";
import { encodeIsoTpFlowControlData } from "../utils/isotp-flow-control";
import { isConfigurationFullyKnown } from "../utils/elm327-configuration-knowledge";

import type {
  Elm327ConfigurationValue,
  Elm327ConfigurationKnowledge,
} from "../types/elm327-configuration-knowledge.types";
import type {
  Elm327ConfigurationPlan,
  Elm327ConfigurationPlanPhase,
  Elm327TemporaryConfigurationPlan,
} from "../types/elm327-configuration-plan.types";
import type { Elm327Configuration } from "../types/elm327-configuration.types";

export class Elm327ConfigurationPlanner {
  private readonly builder = new Elm327CanCommandBuilder();

  private requireKnown<T>(field: Elm327ConfigurationValue<T>): T {
    if (field.status !== "known") {
      throw new Error("A configuração do adaptador é desconhecida.");
    }

    return structuredClone(field.value);
  }

  private readKnownConfiguration(
    knowledge: Elm327ConfigurationKnowledge,
  ): Elm327Configuration {
    if (!isConfigurationFullyKnown(knowledge)) {
      throw new Error(
        "A configuração anterior não está completamente conhecida.",
      );
    }

    return {
      echo: this.requireKnown(knowledge.echo),
      lineFeeds: this.requireKnown(knowledge.lineFeeds),
      headers: this.requireKnown(knowledge.headers),
      spaces: this.requireKnown(knowledge.spaces),
      protocol: this.requireKnown(knowledge.protocol),
      can: {
        transmitHeader: this.requireKnown(knowledge.can.transmitHeader),
        receiveAddress: this.requireKnown(knowledge.can.receiveAddress),
        autoFormatting: this.requireKnown(knowledge.can.autoFormatting),
        flowControl: {
          automatic: this.requireKnown(knowledge.can.flowControl.automatic),
          mode: this.requireKnown(knowledge.can.flowControl.mode),
          header: this.requireKnown(knowledge.can.flowControl.header),
          data: this.requireKnown(knowledge.can.flowControl.data),
        },
      },
    };
  }

  private decodeFlowControlData(data: string) {
    if (typeof data !== "string" || !/^30[0-9A-F]{4}$/i.test(data)) {
      throw new Error("Dados de Flow Control inválidos.");
    }

    const decoded = {
      flowStatus: 0 as const,
      blockSize: Number.parseInt(data.slice(2, 4), 16),
      separationTime: Number.parseInt(data.slice(4, 6), 16),
    };

    // Reutiliza as validações existentes.
    encodeIsoTpFlowControlData(decoded);

    return decoded;
  }

  private validateConfiguration(configuration: Elm327Configuration): void {
    for (const key of ELM327_FORMATTING_KEYS) {
      if (typeof configuration[key] !== "boolean") {
        throw new Error(`Configuração inválida: ${key}.`);
      }
    }

    const { protocol, can } = configuration;
    const { flowControl } = can;

    if (protocol !== "0" && !isCanProtocol(protocol)) {
      throw new Error("Protocolo não suportado pelo planejador.");
    }

    if (
      typeof can.autoFormatting !== "boolean" ||
      typeof flowControl.automatic !== "boolean"
    ) {
      throw new Error("Configuração de transporte inválida.");
    }

    if (
      flowControl.mode !== 0 &&
      flowControl.mode !== 1 &&
      flowControl.mode !== 2
    ) {
      throw new Error("Modo de Flow Control inválido.");
    }

    if (
      flowControl.mode === 1 &&
      (flowControl.header === null || flowControl.data === null)
    ) {
      throw new Error("Modo 1 exige cabeçalho e dados.");
    }

    if (flowControl.mode === 2 && flowControl.data === null) {
      throw new Error("Modo 2 exige dados personalizados.");
    }

    if (flowControl.data !== null) {
      this.decodeFlowControlData(flowControl.data);
    }

    const identifiers = [
      can.transmitHeader,
      can.receiveAddress,
      flowControl.header,
    ];

    if (protocol === "0") {
      if (
        identifiers.some((identifier) => identifier !== null) ||
        flowControl.mode !== 0 ||
        flowControl.data !== null
      ) {
        throw new Error(
          "Configuração automática personalizada não restaurável.",
        );
      }
      return;
    }

    const definition = getCanProtocolDefinition(protocol);

    for (const identifier of identifiers) {
      if (identifier === null) {
        continue;
      }

      const normalized = createCanIdentifier(identifier, definition.format);

      if (identifier !== normalized.hex) {
        throw new Error("Identificador CAN não normalizado.");
      }
    }

    if (
      flowControl.data !== null &&
      flowControl.data !== flowControl.data.toUpperCase()
    ) {
      throw new Error("Dados de Flow Control não normalizados.");
    }
  }

  private buildFormattingCommands(
    source: Elm327Configuration,
    target: Elm327Configuration,
  ): string[] {
    const commands: string[] = [];

    for (const key of ELM327_FORMATTING_KEYS) {
      if (source[key] === target[key]) {
        continue;
      }

      const definition = ELM327_FORMATTING_COMMANDS[key];

      commands.push(target[key] ? definition.enabled : definition.disabled);
    }

    return commands;
  }

  private hasCanChanges(
    source: Elm327Configuration,
    target: Elm327Configuration,
  ): boolean {
    const current = source.can;
    const desired = target.can;

    return (
      source.protocol !== target.protocol ||
      current.transmitHeader !== desired.transmitHeader ||
      current.receiveAddress !== desired.receiveAddress ||
      current.autoFormatting !== desired.autoFormatting ||
      current.flowControl.automatic !== desired.flowControl.automatic ||
      current.flowControl.mode !== desired.flowControl.mode ||
      current.flowControl.header !== desired.flowControl.header ||
      current.flowControl.data !== desired.flowControl.data
    );
  }

  private buildCanCommands(
    source: Elm327Configuration,
    target: Elm327Configuration,
  ): string[] {
    if (!this.hasCanChanges(source, target)) {
      return [];
    }

    const { protocol, can } = target;
    const { flowControl } = can;

    const commands: string[] = [];

    // Desativa Flow Control durante a configuração.
    commands.push(this.builder.buildAutoFlowControl(false).command);

    // Reconstrói o estado CAN a partir do protocolo.
    if (protocol === "0") {
      commands.push("ATSP0");
    } else if (isCanProtocol(protocol)) {
      commands.push(this.builder.buildSelectProtocol(protocol).command);

      if (can.transmitHeader !== null) {
        commands.push(
          this.builder.buildTransmitHeader(protocol, can.transmitHeader)
            .command,
        );
      }

      if (can.receiveAddress !== null) {
        commands.push(
          this.builder.buildReceiveAddress(protocol, can.receiveAddress)
            .command,
        );
      }

      if (flowControl.header !== null) {
        commands.push(
          this.builder.buildFlowControlHeader(protocol, flowControl.header)
            .command,
        );
      }
    } else {
      throw new Error("Protocolo não suportado.");
    }

    if (flowControl.data !== null) {
      commands.push(
        this.builder.buildFlowControlData(
          this.decodeFlowControlData(flowControl.data),
        ).command,
      );
    }

    commands.push(this.builder.buildAutoFormatting(can.autoFormatting).command);
    commands.push(this.builder.buildFlowControlMode(flowControl.mode).command);
    commands.push(
      this.builder.buildAutoFlowControl(flowControl.automatic).command,
    );

    return commands;
  }

  private buildPlan(
    phase: Elm327ConfigurationPlanPhase,
    source: Elm327Configuration,
    target: Elm327Configuration,
  ): Elm327ConfigurationPlan {
    this.validateConfiguration(source);
    this.validateConfiguration(target);

    const formattingCommands = this.buildFormattingCommands(source, target);

    const canCommands = this.buildCanCommands(source, target);

    return {
      phase,
      source: structuredClone(source),
      target: structuredClone(target),
      commands: [...formattingCommands, ...canCommands],
    };
  }

  buildTemporaryPlan(
    knowledge: Elm327ConfigurationKnowledge,
    desired: Elm327Configuration,
  ): Elm327TemporaryConfigurationPlan {
    const original = this.readKnownConfiguration(knowledge);
    const temporary = structuredClone(desired);
    const apply = this.buildPlan("apply", original, temporary);
    const restore = this.buildPlan("restore", temporary, original);

    return {
      original: structuredClone(original),
      temporary: structuredClone(temporary),
      apply,
      restore,
    };
  }
}
