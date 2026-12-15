import { MOCK_OBD_RESPONSES } from "../constants/mock-obd-responses";

import type {
  ObdAdapter,
  ObdDeviceInfo,
  ObdDisconnectListener,
} from "../types/obd.types";

export class MockObdAdapter implements ObdAdapter {
  private connected = false;
  private echo = true;
  private headers = false;
  private spaces = true;
  private lineFeeds = true;
  private busy = false;
  private readonly disconnectListeners = new Set<ObdDisconnectListener>();

  async connect(): Promise<ObdDeviceInfo> {
    await this.delay(1000);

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

      const response = this.executeCommand(normalizedCommand);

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

  private executeCommand(command: string): string {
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

    return this.formatObdResponse(response);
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

    this.emitDisconnect(
      new Error("Conexão com o ELM327 interrompida (simulação)."),
    );
  }
}
