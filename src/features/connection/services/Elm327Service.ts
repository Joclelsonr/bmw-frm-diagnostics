import {
  ELM327_COMMANDS,
  ELM327_INITIALIZATION_COMMANDS,
} from "../constants/elm327-commands";
import { ObdCommandQueue } from "./ObdCommandQueue";

import type { ObdAdapter } from "../types/obd.types";
import type { ObdCommandQueueStatus } from "../types/command-queue.types";
import type { Elm327Info, VehicleConnectionInfo } from "../types/elm327.types";

export class Elm327Service {
  private readonly commandQueue: ObdCommandQueue;

  constructor(adapter: ObdAdapter) {
    this.commandQueue = new ObdCommandQueue(adapter);
  }

  async sendCommand(command: string): Promise<string> {
    const response = await this.commandQueue.enqueue(command);

    return response.trim();
  }

  pauseQueue(reason?: string): void {
    this.commandQueue.pause(reason);
  }

  isQueuePaused(): boolean {
    return this.commandQueue.isPaused();
  }

  resumeQueue(): void {
    this.commandQueue.resume();
  }

  async waitForIdle(): Promise<void> {
    await this.commandQueue.waitForIdle();
  }

  getQueueStatus(): ObdCommandQueueStatus {
    return this.commandQueue.getStatus();
  }

  async reset(): Promise<string> {
    return this.sendCommand(ELM327_COMMANDS.RESET);
  }

  async identify(): Promise<string> {
    const response = await this.sendCommand(ELM327_COMMANDS.IDENTIFY);

    return this.removeEcho(ELM327_COMMANDS.IDENTIFY, response);
  }

  async selectProtocol(): Promise<string> {
    return this.sendCommand(ELM327_COMMANDS.AUTO_PROTOCOL);
  }

  async getProtocol(): Promise<string> {
    return this.sendCommand(ELM327_COMMANDS.READ_PROTOCOL);
  }

  async getVoltage(): Promise<number> {
    const response = await this.sendCommand(ELM327_COMMANDS.READ_VOLTAGE);

    const match = response.match(/(\d+(?:\.\d+)?)\s*V/i);

    if (!match) {
      throw new Error(`Não foi possível interpretar a tensão: ${response}`);
    }

    return Number(match[1]);
  }

  async initialize(): Promise<Elm327Info> {
    const resetResponse = await this.reset();

    if (!/ELM327/i.test(resetResponse)) {
      throw new Error(`Falha ao reiniciar o ELM327: ${resetResponse}`);
    }

    for (const command of ELM327_INITIALIZATION_COMMANDS) {
      await this.executeConfiguration(command);
    }

    const version = await this.identify();

    if (!/ELM327/i.test(version)) {
      throw new Error(`Adaptador não identificado: ${version}`);
    }

    let voltage: number | null = null;

    try {
      voltage = await this.getVoltage();
    } catch (error) {
      if (this.isQueuePaused()) throw error;
      // A leitura de tensão não impede a inicialização.
    }

    return {
      version,
      voltage,
    };
  }

  async checkVehicleConnection(): Promise<VehicleConnectionInfo> {
    try {
      const response = await this.sendCommand(ELM327_COMMANDS.SUPPORTED_PIDS);

      const normalizedResponse = response.toUpperCase().replace(/\s+/g, "");

      const hasValidResponse = /4100[0-9A-F]{8}/.test(normalizedResponse);

      if (!hasValidResponse) {
        return {
          status: "unavailable",
          protocol: null,
          supportedPids: null,
          error: `Veículo sem resposta válida: ${response}`,
        };
      }

      let protocol: string | null = null;

      try {
        protocol = await this.getProtocol();
      } catch (error) {
        if (this.isQueuePaused()) throw error;
        // A comunicação OBD já foi confirmada.
      }

      return {
        status: "connected",
        protocol,
        supportedPids: response,
        error: null,
      };
    } catch (error) {
      if (this.isQueuePaused()) throw error;
      return {
        status: "unavailable",
        protocol: null,
        supportedPids: null,
        error:
          error instanceof Error
            ? error.message
            : "Falha na comunicação com o veículo.",
      };
    }
  }

  private async executeConfiguration(command: string): Promise<void> {
    const response = await this.sendCommand(command);

    const normalizedResponse = this.removeEcho(command, response);

    if (normalizedResponse.toUpperCase() !== "OK") {
      throw new Error(`Falha ao executar ${command}: ${response}`);
    }
  }

  private removeEcho(command: string, response: string): string {
    const normalizedResponse = response.trim();

    if (normalizedResponse.toUpperCase().startsWith(command.toUpperCase())) {
      return normalizedResponse.slice(command.length).trim();
    }

    return normalizedResponse;
  }
}
