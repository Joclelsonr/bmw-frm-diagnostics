import {
  MOCK_CAN_VEHICLE_PROTOCOL,
  createDefaultMockCanConfiguration,
} from "../constants/mock-can-configuration";
import {
  isCanProtocol,
  createCanIdentifier,
  getCanProtocolDefinition,
} from "../utils/can-addressing";
import {
  decodeIsoTpFlowControlData,
  encodeIsoTpFlowControlData,
} from "../utils/isotp-flow-control";

import type { CanProtocol } from "../types/can-addressing.types";
import type { Elm327CanFlowControlMode } from "../types/elm327-configuration.types";
import type { MockCanConfigurationState } from "../types/mock-can-configuration.types";

export class MockCanConfiguration {
  private state: MockCanConfigurationState =
    createDefaultMockCanConfiguration();

  private setAutoFormatting(value: string): string {
    if (value !== "0" && value !== "1") {
      return "?";
    }

    this.state.autoFormatting = value === "1";

    return "OK";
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

  private isFlowControlModeReady(mode: Elm327CanFlowControlMode): boolean {
    const flowControl = this.state.flowControl;

    if (mode === 0) {
      return true;
    }

    const protocol = this.getConfigurationProtocol();

    if (protocol === null || flowControl.data === null) {
      return false;
    }

    try {
      decodeIsoTpFlowControlData(flowControl.data);

      if (mode === 2) {
        return true;
      }

      if (mode === 1) {
        if (flowControl.header === null) {
          return false;
        }

        const definition = getCanProtocolDefinition(protocol);

        const header = createCanIdentifier(
          flowControl.header.hex,
          definition.format,
        );

        return (
          header.format === flowControl.header.format &&
          header.value === flowControl.header.value
        );
      }

      return false;
    } catch {
      return false;
    }
  }

  private setAutoFlowControl(value: string): string {
    if (value !== "0" && value !== "1") {
      return "?";
    }

    const enabled = value === "1";

    if (enabled && !this.isFlowControlModeReady(this.state.flowControl.mode)) {
      return "?";
    }

    this.state.flowControl.automatic = enabled;

    return "OK";
  }

  private setFlowControlHeader(identifier: string): string {
    if (this.state.flowControl.automatic) {
      return "?";
    }

    const protocol = this.getConfigurationProtocol();

    if (protocol === null) {
      return "?";
    }

    try {
      const definition = getCanProtocolDefinition(protocol);

      const header = createCanIdentifier(identifier, definition.format);

      this.state.flowControl.header = header;

      return "OK";
    } catch {
      return "?";
    }
  }

  private setFlowControlData(value: string): string {
    if (this.state.flowControl.automatic) {
      return "?";
    }

    try {
      const decoded = decodeIsoTpFlowControlData(value);

      const encoded = encodeIsoTpFlowControlData(decoded);

      this.state.flowControl.data = encoded;

      return "OK";
    } catch {
      return "?";
    }
  }

  private setFlowControlMode(value: string): string {
    if (this.state.flowControl.automatic) {
      return "?";
    }

    if (value !== "0" && value !== "1" && value !== "2") {
      return "?";
    }

    const mode = Number(value) as Elm327CanFlowControlMode;

    if (!this.isFlowControlModeReady(mode)) {
      return "?";
    }

    this.state.flowControl.mode = mode;

    return "OK";
  }

  getState(): MockCanConfigurationState {
    return structuredClone(this.state);
  }

  reset(): void {
    this.state = createDefaultMockCanConfiguration();
  }

  processCommand(command: string): string | null {
    if (typeof command !== "string" || /[^A-Za-z0-9@ ]/.test(command)) {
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

    if (normalized.startsWith("ATCAF")) {
      return this.setAutoFormatting(normalized.slice(5));
    }

    if (normalized.startsWith("ATCFC")) {
      return this.setAutoFlowControl(normalized.slice(5));
    }

    if (normalized.startsWith("ATFCSH")) {
      return this.setFlowControlHeader(normalized.slice(6));
    }

    if (normalized.startsWith("ATFCSD")) {
      return this.setFlowControlData(normalized.slice(6));
    }

    if (normalized.startsWith("ATFCSM")) {
      return this.setFlowControlMode(normalized.slice(6));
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

  isVehicleProtocolCompatible(): boolean {
    return this.state.activeProtocol === MOCK_CAN_VEHICLE_PROTOCOL;
  }

  resolveVehicleProtocol(): boolean {
    const selected = this.state.selectedProtocol;

    if (selected !== "0" && selected !== MOCK_CAN_VEHICLE_PROTOCOL) {
      this.state.activeProtocol = null;

      return false;
    }

    this.resolveProtocol();

    return this.isVehicleProtocolCompatible();
  }
}
