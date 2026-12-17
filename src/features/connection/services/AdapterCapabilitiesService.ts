import {
  ADAPTER_CAPABILITIES,
  ADAPTER_CAPABILITY_LIST,
} from "../constants/adapter-capabilities";

import type {
  AdapterCapabilityId,
  AdapterCapabilityResult,
  AdapterCapabilitiesReport,
} from "../types/adapter-capabilities.types";

type CommandExecutor = (command: string) => Promise<string>;

export class AdapterCapabilitiesService {
  private readonly sendCommand: CommandExecutor;

  constructor(sendCommand: CommandExecutor) {
    this.sendCommand = sendCommand;
  }

  private normalizeResponse(command: string, response: string): string {
    return response
      .replace(/>/g, "")
      .split(/[\r\n]+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .filter(
        (line) =>
          line.replace(/\s/g, "").toUpperCase() !== command.toUpperCase(),
      )
      .join("\n")
      .trim();
  }

  private isValidResponse(id: AdapterCapabilityId, response: string): boolean {
    switch (id) {
      case "identity":
        return /ELM327|STN\d+|OBDLINK/i.test(response);

      case "voltage":
        return /^\d+(?:\.\d+)?\s*V$/i.test(response);

      case "protocolNumber":
        return /^(?:[0-9A-C]|A[0-9A-C])$/i.test(response);

      case "description":
      case "deviceIdentifier":
      case "protocol":
        return response.length > 0 && response.toUpperCase() !== "OK";
    }
  }

  async check(id: AdapterCapabilityId): Promise<AdapterCapabilityResult> {
    const definition = ADAPTER_CAPABILITIES[id];

    const startedAt = performance.now();

    const createResult = (
      status: AdapterCapabilityResult["status"],
      response: string | null,
      error: string | null,
    ): AdapterCapabilityResult => ({
      id,
      command: definition.command,
      status,
      response,
      durationMs: Math.round(performance.now() - startedAt),
      checkedAt: Date.now(),
      error,
    });

    try {
      const rawResponse = await this.sendCommand(definition.command);

      const response = this.normalizeResponse(definition.command, rawResponse);

      if (response === "?") {
        return createResult(
          "unsupported",
          response,
          "Comando não reconhecido pelo adaptador.",
        );
      }

      if (
        /^(?:ERROR|NO DATA|STOPPED|UNABLE TO CONNECT|CAN ERROR|BUS ERROR|BUFFER FULL|DATA ERROR|BUS INIT.*)$/im.test(
          response,
        )
      ) {
        return createResult("error", response, "O adaptador retornou um erro.");
      }

      if (!this.isValidResponse(id, response)) {
        return createResult(
          "unknown",
          response,
          "Resposta inesperada ou inconclusiva.",
        );
      }

      return createResult("supported", response, null);
    } catch (error) {
      return createResult(
        "error",
        null,
        error instanceof Error
          ? error.message
          : "Falha na comunicação com o adaptador.",
      );
    }
  }

  async checkAll(): Promise<AdapterCapabilitiesReport> {
    const startedAt = Date.now();

    const results: AdapterCapabilityResult[] = [];

    for (const capability of ADAPTER_CAPABILITY_LIST) {
      const result = await this.check(capability.id);

      results.push(result);

      // Interrompe a investigação em caso de falha
      // no transporte ou erro retornado pelo adaptador.
      if (result.status === "error") {
        break;
      }
    }

    return {
      results,
      startedAt,
      finishedAt: Date.now(),
      completed: results.length === ADAPTER_CAPABILITY_LIST.length,
    };
  }
}
