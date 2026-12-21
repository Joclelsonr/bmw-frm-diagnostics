import { ELM327_CAN_COMMANDS } from "../constants/elm327-can-commands";

import {
  createCanIdentifier,
  getCanProtocolDefinition,
} from "../utils/can-addressing";

import type {
  Elm327CanCommand,
  Elm327CanAddressingCommandPlan,
} from "../types/elm327-can-command.types";
import type { CanProtocol } from "../types/can-addressing.types";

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

  buildAddressing(
    protocol: CanProtocol,
    transmitHeader: string,
  ): Elm327CanAddressingCommandPlan {
    const definition = getCanProtocolDefinition(protocol);

    const header = createCanIdentifier(transmitHeader, definition.format);

    const commands = [
      this.buildSelectProtocol(protocol),

      this.buildTransmitHeader(protocol, header.hex),
    ];

    return {
      protocol,
      transmitHeader: header,
      commands,
    };
  }
}
