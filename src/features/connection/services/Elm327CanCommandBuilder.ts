import { ELM327_CAN_COMMANDS } from "../constants/elm327-can-commands";

import {
  createCanIdentifier,
  getCanProtocolDefinition,
} from "../utils/can-addressing";
import { encodeIsoTpFlowControlData } from "../utils/isotp-flow-control";

import type {
  Elm327CanCommand,
  Elm327CanAddressingCommandPlan,
} from "../types/elm327-can-command.types";
import type {
  IsoTpFlowControlData,
  Elm327FlowControlOptions,
  Elm327CanTransportOptions,
} from "../types/elm327-flow-control.types";
import type { CanProtocol } from "../types/can-addressing.types";
import type { Elm327CanFlowControlMode } from "../types/elm327-configuration.types";

export class Elm327CanCommandBuilder {
  buildSelectProtocol(protocol: CanProtocol): Elm327CanCommand {
    const definition = getCanProtocolDefinition(protocol);

    return {
      type: "protocol",

      command: `${ELM327_CAN_COMMANDS.SELECT_PROTOCOL}${definition.protocol}`,

      description: `Selecionar protocolo ${definition.description}`,
    };
  }

  buildTransmitHeader(
    protocol: CanProtocol,
    identifier: string,
  ): Elm327CanCommand {
    const definition = getCanProtocolDefinition(protocol);

    const header = createCanIdentifier(identifier, definition.format);

    return {
      type: "transmit-header",

      command: `${ELM327_CAN_COMMANDS.SET_TRANSMIT_HEADER}${header.hex}`,

      description: `Definir cabeçalho de transmissão ${header.hex}`,
    };
  }

  buildFlowControl(
    protocol: CanProtocol,
    options: Elm327FlowControlOptions,
  ): Elm327CanCommand[] {
    getCanProtocolDefinition(protocol);

    if (!options || typeof options.automatic !== "boolean") {
      throw new Error("Opções de Flow Control inválidas.");
    }

    if (options.mode !== 0 && options.mode !== 1 && options.mode !== 2) {
      throw new Error("Modo de Flow Control inválido.");
    }

    if (!options.automatic && options.mode !== 0) {
      throw new Error("Flow Control desativado exige modo 0.");
    }

    switch (options.mode) {
      case 0: {
        if (options.header !== undefined || options.data !== undefined) {
          throw new Error("Modo 0 não aceita parâmetros personalizados.");
        }

        return [
          this.buildAutoFlowControl(false),

          this.buildFlowControlMode(0),

          ...(options.automatic ? [this.buildAutoFlowControl(true)] : []),
        ];
      }

      case 1: {
        if (typeof options.header !== "string" || !options.data) {
          throw new Error("Modo 1 exige cabeçalho e dados.");
        }

        return [
          this.buildAutoFlowControl(false),

          this.buildFlowControlHeader(protocol, options.header),

          this.buildFlowControlData(options.data),

          this.buildFlowControlMode(1),

          this.buildAutoFlowControl(true),
        ];
      }

      case 2: {
        if (options.header !== undefined || !options.data) {
          throw new Error("Modo 2 exige somente dados personalizados.");
        }

        return [
          this.buildAutoFlowControl(false),

          this.buildFlowControlData(options.data),

          this.buildFlowControlMode(2),

          this.buildAutoFlowControl(true),
        ];
      }
    }
  }

  buildFlowControlHeader(
    protocol: CanProtocol,
    identifier: string,
  ): Elm327CanCommand {
    const definition = getCanProtocolDefinition(protocol);

    const header = createCanIdentifier(identifier, definition.format);

    return {
      type: "flow-control-header",

      command: `${ELM327_CAN_COMMANDS.SET_FLOW_CONTROL_HEADER}${header.hex}`,

      description: `Definir cabeçalho de Flow Control ${header.hex}`,
    };
  }

  buildTransportConfiguration(
    options: Elm327CanTransportOptions,
  ): Elm327CanCommand[] {
    getCanProtocolDefinition(options.protocol);

    return [
      this.buildAutoFormatting(options.autoFormatting),

      ...this.buildFlowControl(options.protocol, options.flowControl),
    ];
  }

  buildFlowControlMode(mode: Elm327CanFlowControlMode): Elm327CanCommand {
    if (mode !== 0 && mode !== 1 && mode !== 2) {
      throw new Error("Modo de Flow Control inválido.");
    }

    return {
      type: "flow-control-mode",

      command: `${ELM327_CAN_COMMANDS.SET_FLOW_CONTROL_MODE}${mode}`,

      description: `Selecionar modo de Flow Control ${mode}`,
    };
  }

  buildReceiveAddress(
    protocol: CanProtocol,
    identifier: string,
  ): Elm327CanCommand {
    const definition = getCanProtocolDefinition(protocol);

    const address = createCanIdentifier(identifier, definition.format);

    return {
      type: "receive-address",

      command: `${ELM327_CAN_COMMANDS.SET_RECEIVE_ADDRESS}${address.hex}`,

      description: `Definir filtro de recebimento ${address.hex}`,
    };
  }

  buildResetReceiveAddress(): Elm327CanCommand {
    return {
      type: "reset-receive-address",

      command: ELM327_CAN_COMMANDS.RESET_RECEIVE_ADDRESS,

      description: "Restaurar filtro padrão de recebimento CAN",
    };
  }

  buildFlowControlData(data: IsoTpFlowControlData): Elm327CanCommand {
    const encoded = encodeIsoTpFlowControlData(data);

    return {
      type: "flow-control-data",

      command: `${ELM327_CAN_COMMANDS.SET_FLOW_CONTROL_DATA}${encoded}`,

      description: `Definir dados de Flow Control ${encoded}`,
    };
  }

  buildAutoFormatting(enabled: boolean): Elm327CanCommand {
    if (typeof enabled !== "boolean") {
      throw new Error("Configuração de formatação CAN inválida.");
    }

    return {
      type: "can-auto-formatting",

      command: enabled
        ? ELM327_CAN_COMMANDS.AUTO_FORMATTING.enabled
        : ELM327_CAN_COMMANDS.AUTO_FORMATTING.disabled,

      description: enabled
        ? "Ativar formatação automática CAN"
        : "Desativar formatação automática CAN",
    };
  }

  buildAutoFlowControl(enabled: boolean): Elm327CanCommand {
    if (typeof enabled !== "boolean") {
      throw new Error("Configuração de Flow Control inválida.");
    }

    return {
      type: "can-auto-flow-control",

      command: enabled
        ? ELM327_CAN_COMMANDS.AUTO_FLOW_CONTROL.enabled
        : ELM327_CAN_COMMANDS.AUTO_FLOW_CONTROL.disabled,

      description: enabled
        ? "Ativar Flow Control automático"
        : "Desativar Flow Control automático",
    };
  }

  buildAddressing(
    protocol: CanProtocol,
    transmitHeader: string,
    receiveAddress: string | null = null,
  ): Elm327CanAddressingCommandPlan {
    const definition = getCanProtocolDefinition(protocol);

    const header = createCanIdentifier(transmitHeader, definition.format);

    const address =
      receiveAddress === null
        ? null
        : createCanIdentifier(receiveAddress, definition.format);

    const commands = [
      this.buildSelectProtocol(protocol),

      this.buildTransmitHeader(protocol, header.hex),

      address === null
        ? this.buildResetReceiveAddress()
        : this.buildReceiveAddress(protocol, address.hex),
    ];

    return {
      protocol,
      transmitHeader: header,
      receiveAddress: address,
      commands,
    };
  }
}
