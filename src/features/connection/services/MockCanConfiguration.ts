import {
  MOCK_CAN_VEHICLE_PROTOCOL,
  createDefaultMockCanConfiguration,
} from "../constants/mock-can-configuration";
import {
  isCanProtocol,
  createCanIdentifier,
  getCanProtocolDefinition,
} from "../utils/can-addressing";

import type { CanProtocol } from "../types/can-addressing.types";
import type { MockCanConfigurationState } from "../types/mock-can-configuration.types";

export class MockCanConfiguration {
  private state: MockCanConfigurationState =
    createDefaultMockCanConfiguration();

  getState(): MockCanConfigurationState {
    return structuredClone(this.state);
  }

  reset(): void {
    this.state = createDefaultMockCanConfiguration();
  }

  processCommand(command: string): string | null {
    if (typeof command !== "string" || /[^A-Za-z0-9 ]/.test(command)) {
      return "?";
    }

    const normalized = command.trim().toUpperCase().replace(/ /g, "");

    if (!normalized) {
      return "?";
    }

    if (normalized === "ATDP") {
      return this.getProtocolDescription();
    }

    if (normalized === "ATDPN") {
      return this.getProtocolNumber();
    }

    if (normalized.startsWith("ATSP")) {
      const protocol = normalized.slice(4);

      return this.selectProtocol(protocol);
    }

    if (normalized.startsWith("ATSH")) {
      const identifier = normalized.slice(4);

      return this.setTransmitHeader(identifier);
    }

    if (normalized === "ATCRA") {
      return this.resetReceiveAddress();
    }

    if (normalized.startsWith("ATCRA")) {
      const identifier = normalized.slice(5);

      return this.setReceiveAddress(identifier);
    }

    return null;
  }

  getSelectedProtocol(): "0" | CanProtocol {
    return this.state.selectedProtocol;
  }

  getActiveProtocol(): CanProtocol | null {
    return this.state.activeProtocol;
  }

  hasActiveProtocol(): boolean {
    return this.state.activeProtocol !== null;
  }

  resolveProtocol(): CanProtocol {
    if (this.state.activeProtocol !== null) {
      return this.state.activeProtocol;
    }

    const selected = this.state.selectedProtocol;

    const protocol = selected === "0" ? MOCK_CAN_VEHICLE_PROTOCOL : selected;

    getCanProtocolDefinition(protocol);

    this.state.activeProtocol = protocol;

    return protocol;
  }

  getProtocolDescription(): string {
    const selected = this.state.selectedProtocol;

    const protocol = this.state.activeProtocol;

    if (protocol === null) {
      if (selected === "0") {
        return "AUTO";
      }

      return getCanProtocolDefinition(selected).description;
    }

    const definition = getCanProtocolDefinition(protocol);

    return selected === "0"
      ? `AUTO, ${definition.description}`
      : definition.description;
  }

  getProtocolNumber(): string {
    const selected = this.state.selectedProtocol;

    const protocol = this.state.activeProtocol;

    if (protocol === null) {
      return selected;
    }

    return selected === "0" ? `A${protocol}` : protocol;
  }

  private selectProtocol(protocol: string): string {
    if (protocol !== "0" && !isCanProtocol(protocol)) {
      return "?";
    }

    this.state.selectedProtocol = protocol;

    this.state.activeProtocol = null;

    this.state.transmitHeader = null;

    this.state.receiveAddress = null;

    this.state.flowControl = {
      automatic: this.state.flowControl.automatic,
      mode: 0,
      header: null,
      data: null,
    };

    return "OK";
  }

  private getConfigurationProtocol(): CanProtocol | null {
    if (this.state.activeProtocol !== null) {
      return this.state.activeProtocol;
    }

    if (this.state.selectedProtocol !== "0") {
      return this.state.selectedProtocol;
    }

    return null;
  }

  private setTransmitHeader(identifier: string): string {
    const protocol = this.getConfigurationProtocol();

    if (protocol === null) {
      return "?";
    }

    try {
      const definition = getCanProtocolDefinition(protocol);

      const header = createCanIdentifier(identifier, definition.format);

      this.state.transmitHeader = header;

      return "OK";
    } catch {
      return "?";
    }
  }

  private setReceiveAddress(identifier: string): string {
    const protocol = this.getConfigurationProtocol();

    if (protocol === null) {
      return "?";
    }

    try {
      const definition = getCanProtocolDefinition(protocol);

      const address = createCanIdentifier(identifier, definition.format);

      this.state.receiveAddress = address;

      return "OK";
    } catch {
      return "?";
    }
  }

  private resetReceiveAddress(): string {
    this.state.receiveAddress = null;

    return "OK";
  }
}
