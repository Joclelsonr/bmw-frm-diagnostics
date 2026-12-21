import {
  MOCK_CAN_VEHICLE_PROTOCOL,
  createDefaultMockCanConfiguration,
} from "../constants/mock-can-configuration";
import { getCanProtocolDefinition } from "../utils/can-addressing";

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
}
