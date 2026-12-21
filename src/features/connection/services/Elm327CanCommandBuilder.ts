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
