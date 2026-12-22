import { MOCK_OBD_RESPONSES } from "../constants/mock-obd-responses";

import { filterMockCanResponse } from "../utils/mock-can-response";
import { MockCanConfiguration } from "../services/MockCanConfiguration";

import type {
  ObdAdapter,
  ObdDeviceInfo,
  ObdDisconnectListener,
} from "../types/obd.types";
import type { MockObdFault } from "../types/mock-obd.types";
import type { Elm327Configuration } from "../types/elm327-configuration.types";
import type { MockCanConfigurationState } from "../types/mock-can-configuration.types";

export class MockObdAdapter implements ObdAdapter {
  private connected = false;
  private echo = true;
  private headers = false;
  private spaces = true;
  private lineFeeds = true;
  private busy = false;
  private pendingFault: MockObdFault | null = null;
  private readonly canConfiguration = new MockCanConfiguration();
  private readonly disconnectListeners = new Set<ObdDisconnectListener>();

  private executeCommand(command: string): string {
    const canResponse = this.canConfiguration.processCommand(command);
    if (canResponse !== null) {
      return canResponse;
    }

    switch (command) {
      case "ATZ":
        this.resetSettings();
        return MOCK_OBD_RESPONSES.ATZ;

      case "ATE0":
        this.echo = false;
        return "OK";

      case "ATE1":
        this.echo = true;
        return "OK";

      case "ATH0":
        this.headers = false;
        return "OK";

      case "ATH1":
        this.headers = true;
        return "OK";

      case "ATS0":
        this.spaces = false;
        return "OK";

      case "ATS1":
        this.spaces = true;
        return "OK";

      case "ATL0":
        this.lineFeeds = false;
        return "OK";

      case "ATL1":
        this.lineFeeds = true;
        return "OK";

      case "ATSP0":
        return "OK";
    }

    const response = MOCK_OBD_RESPONSES[command];

    if (!response) {
      return command.startsWith("AT") ? "?" : "NO DATA";
    }

    if (command.startsWith("AT")) {
      return response;
    }

    if (!this.canConfiguration.resolveVehicleProtocol()) {
      return "NO DATA";
    }

    const filteredResponse = filterMockCanResponse(
      response,
      this.canConfiguration.getState(),
    );

    if (filteredResponse === "NO DATA") {
      return filteredResponse;
    }

    return this.formatObdResponse(filteredResponse);

    // return this.formatObdResponse(response);
  }

  private formatObdResponse(response: string): string {
    return response
      .split("\r")
      .map((frame) => {
        let parts = frame.trim().split(/\s+/);

        if (!this.headers) {
          parts = parts.slice(2);
        }

        return parts.join(this.spaces ? " " : "");
      })
      .join("\r");
  }

  private resetSettings(): void {
    this.echo = true;
    this.headers = false;
    this.spaces = true;
    this.lineFeeds = true;
    this.canConfiguration.reset();
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }

  private emitDisconnect(error: Error): void {
    for (const listener of this.disconnectListeners) {
      listener(error);
    }
  }

  private consumeFault(command: string): MockObdFault | null {
    const fault = this.pendingFault;

    if (!fault || fault.command !== command) {
      return null;
    }

    this.pendingFault = null;

    return fault;
  }

  private executeFault(fault: MockObdFault): string {
    switch (fault.type) {
      case "invalid-response":
        return "?";

      case "transport-error":
        throw new Error(`Falha de transporte simulada: ${fault.command}`);

      case "disconnect":
        this.simulateDisconnect();

        throw new Error(`Desconexão simulada: ${fault.command}`);
    }
  }

  async connect(): Promise<ObdDeviceInfo> {
    await this.delay(1000);

    this.clearFault();
    this.resetSettings();
    this.connected = true;

    return {
      name: "ELM327 Simulator",
      protocol: "ISO 15765-4 (CAN 11/500)",
      connectionType: "simulated",
      isMock: true,
    };
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.clearFault();

    await this.delay(300);
  }

  async sendCommand(command: string): Promise<string> {
    if (!this.connected) {
      throw new Error("Adaptador OBD não conectado.");
    }

    if (this.busy) {
      throw new Error("Já existe um comando aguardando resposta.");
    }

    const normalizedCommand = command.trim().toUpperCase().replace(/\s+/g, "");

    if (!normalizedCommand) {
      throw new Error("Comando vazio.");
    }

    this.busy = true;

    try {
      await this.delay(300);

      if (!this.connected) {
        throw new Error("Adaptador desconectado.");
      }

      const previousEcho = this.echo;

      const fault = this.consumeFault(normalizedCommand);

      const response = fault
        ? this.executeFault(fault)
        : this.executeCommand(normalizedCommand);

      const separator = this.lineFeeds ? "\r\n" : "\r";

      const formattedResponse = response.split("\r").join(separator);

      if (previousEcho) {
        return [normalizedCommand, formattedResponse].join(separator);
      }

      return formattedResponse;
    } finally {
      this.busy = false;
    }
  }

  getCanConfiguration(): MockCanConfigurationState {
    return this.canConfiguration.getState();
  }

  getConfiguration(): Elm327Configuration {
    if (!this.connected) {
      throw new Error(
        "Não é possível consultar a configuração do simulador desconectado.",
      );
    }

    if (this.busy) {
      throw new Error(
        "Não é possível consultar a configuração durante um comando.",
      );
    }

    const can = this.getCanConfiguration();

    return {
      echo: this.echo,
      lineFeeds: this.lineFeeds,
      headers: this.headers,
      spaces: this.spaces,
      protocol: can.selectedProtocol,
      can: {
        transmitHeader: can.transmitHeader?.hex ?? null,
        receiveAddress: can.receiveAddress?.hex ?? null,
        autoFormatting: can.autoFormatting,
        flowControl: {
          automatic: can.flowControl.automatic,
          mode: can.flowControl.mode,
          header: can.flowControl.header?.hex ?? null,
          data: can.flowControl.data,
        },
      },
    };
  }

  injectFault(fault: MockObdFault): void {
    if (!this.connected) {
      throw new Error(
        "Não é possível simular falhas com o adaptador desconectado.",
      );
    }

    if (this.busy || this.pendingFault) {
      throw new Error("O simulador já possui uma operação ou falha pendente.");
    }

    this.pendingFault = {
      command: fault.command.trim().toUpperCase().replace(/ /g, ""),

      type: fault.type,
    };
  }

  clearFault(): void {
    this.pendingFault = null;
  }

  onDisconnect(listener: ObdDisconnectListener): () => void {
    this.disconnectListeners.add(listener);

    return () => {
      this.disconnectListeners.delete(listener);
    };
  }

  simulateDisconnect(): void {
    if (!this.connected) {
      return;
    }

    this.connected = false;
    this.clearFault();

    this.emitDisconnect(
      new Error("Conexão com o ELM327 interrompida (simulação)."),
    );
  }
}
