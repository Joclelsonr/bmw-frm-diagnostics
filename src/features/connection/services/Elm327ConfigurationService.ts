import {
  createDefaultElm327Configuration,
  createInitialElm327ConfigurationState,
  ELM327_FORMATTING_COMMANDS,
  ELM327_FORMATTING_KEYS,
} from "../constants/elm327-configuration";

import type {
  Elm327Configuration,
  Elm327ConfigurationPatch,
  Elm327ConfigurationState,
  Elm327ConfigurationExecutor,
  Elm327ConfigurationApplyResult,
  Elm327ConfigurationCommandResult,
} from "../types/elm327-configuration.types";

export class Elm327ConfigurationService {
  private readonly execute: Elm327ConfigurationExecutor;

  private state: Elm327ConfigurationState =
    createInitialElm327ConfigurationState();
  private busy = false;
  private generation = 0;

  constructor(execute: Elm327ConfigurationExecutor) {
    this.execute = execute;
  }

  getState(): Elm327ConfigurationState {
    return structuredClone(this.state);
  }

  isBusy(): boolean {
    return this.busy;
  }

  markInitialized(): void {
    if (this.busy) {
      throw new Error("Existe uma configuração em andamento.");
    }

    this.generation += 1;

    this.state = {
      status: "default",
      configuration: createDefaultElm327Configuration(),
      lastUpdatedAt: Date.now(),
      error: null,
    };
  }

  invalidate(error?: string): void {
    this.generation += 1;

    this.state = {
      status: error ? "error" : "unknown",
      configuration: null,
      lastUpdatedAt: Date.now(),
      error: error ?? null,
    };
  }

  private validateSession(generation: number): void {
    if (generation !== this.generation) {
      throw new Error("Sessão de configuração interrompida.");
    }
  }

  private getKnownConfiguration(): Elm327Configuration {
    if (!this.state.configuration) {
      throw new Error("A configuração do adaptador é desconhecida.");
    }

    return structuredClone(this.state.configuration);
  }

  private mergeConfiguration(
    current: Elm327Configuration,
    patch: Elm327ConfigurationPatch,
  ): Elm327Configuration {
    return {
      echo: patch.echo ?? current.echo,

      lineFeeds: patch.lineFeeds ?? current.lineFeeds,

      headers: patch.headers ?? current.headers,

      spaces: patch.spaces ?? current.spaces,

      protocol: patch.protocol ?? current.protocol,

      can: {
        transmitHeader:
          patch.can?.transmitHeader !== undefined
            ? patch.can.transmitHeader
            : current.can.transmitHeader,

        receiveAddress:
          patch.can?.receiveAddress !== undefined
            ? patch.can.receiveAddress
            : current.can.receiveAddress,

        autoFormatting: patch.can?.autoFormatting ?? current.can.autoFormatting,

        flowControl: {
          automatic:
            patch.can?.flowControl?.automatic ??
            current.can.flowControl.automatic,

          mode: patch.can?.flowControl?.mode ?? current.can.flowControl.mode,

          header:
            patch.can?.flowControl?.header !== undefined
              ? patch.can.flowControl.header
              : current.can.flowControl.header,

          data:
            patch.can?.flowControl?.data !== undefined
              ? patch.can.flowControl.data
              : current.can.flowControl.data,
        },
      },
    };
  }

  private validatePatch(patch: Elm327ConfigurationPatch): void {
    const allowedKeys = new Set<string>(ELM327_FORMATTING_KEYS);

    for (const key of Object.keys(patch)) {
      if (!allowedKeys.has(key)) {
        throw new Error(`A configuração "${key}" ainda não está autorizada.`);
      }
    }

    for (const key of ELM327_FORMATTING_KEYS) {
      const value = patch[key];

      if (value !== undefined && typeof value !== "boolean") {
        throw new Error(`Valor inválido para a configuração "${key}".`);
      }
    }
  }

  private buildCommands(
    current: Elm327Configuration,
    target: Elm327Configuration,
  ): string[] {
    const commands: string[] = [];

    for (const key of ELM327_FORMATTING_KEYS) {
      if (current[key] === target[key]) {
        continue;
      }

      const definition = ELM327_FORMATTING_COMMANDS[key];

      commands.push(target[key] ? definition.enabled : definition.disabled);
    }

    return commands;
  }

  private normalizeResponse(command: string, response: string): string {
    return response
      .replace(/>/g, "")
      .split(/[\r\n]+/)
      .map((line) => line.trim().toUpperCase())
      .filter(Boolean)
      .filter((line) => line !== command.toUpperCase())
      .join("\n");
  }

  private async executeConfigurationCommand(
    command: string,
  ): Promise<Elm327ConfigurationCommandResult> {
    const startedAt = Date.now();

    let response: string | null = null;

    try {
      response = await this.execute(command);

      const normalizedResponse = this.normalizeResponse(command, response);

      if (normalizedResponse !== "OK") {
        throw new Error(`Falha ao executar ${command}: ${response}`);
      }

      return {
        command,
        response,
        success: true,
        durationMs: Date.now() - startedAt,
        error: null,
      };
    } catch (error) {
      return {
        command,
        response,
        success: false,
        durationMs: Date.now() - startedAt,

        error:
          error instanceof Error
            ? error.message
            : "Falha ao configurar o adaptador.",
      };
    }
  }

  private isDefaultConfiguration(configuration: Elm327Configuration): boolean {
    const defaults = createDefaultElm327Configuration();

    return JSON.stringify(configuration) === JSON.stringify(defaults);
  }

  private async applyConfiguration(
    patch: Elm327ConfigurationPatch,
    operation: "applying" | "restoring",
  ): Promise<Elm327ConfigurationApplyResult> {
    if (this.busy) {
      throw new Error("Já existe uma configuração em andamento.");
    }

    this.validatePatch(patch);

    const current = this.getKnownConfiguration();

    const target = this.mergeConfiguration(current, patch);

    const commands = this.buildCommands(current, target);

    const startedAt = Date.now();

    const results: Elm327ConfigurationCommandResult[] = [];

    const generation = this.generation;

    this.busy = true;

    this.state = {
      ...this.state,
      status: operation,
      configuration: null,
      error: null,
    };

    try {
      for (const command of commands) {
        this.validateSession(generation);

        const result = await this.executeConfigurationCommand(command);

        results.push(result);

        this.validateSession(generation);

        if (!result.success) {
          throw new Error(result.error ?? "Falha ao configurar o adaptador.");
        }
      }

      this.validateSession(generation);

      this.state = {
        status: this.isDefaultConfiguration(target) ? "default" : "custom",

        configuration: structuredClone(target),
        lastUpdatedAt: Date.now(),
        error: null,
      };

      return {
        success: true,
        configuration: structuredClone(target),
        commands: results,
        startedAt,
        finishedAt: Date.now(),
        error: null,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Falha na configuração do ELM327.";

      if (generation === this.generation) {
        this.invalidate(message);
      }

      return {
        success: false,
        configuration: null,
        commands: results,
        startedAt,
        finishedAt: Date.now(),
        error: message,
      };
    } finally {
      this.busy = false;
    }
  }

  async apply(
    patch: Elm327ConfigurationPatch,
  ): Promise<Elm327ConfigurationApplyResult> {
    return this.applyConfiguration(patch, "applying");
  }

  async restoreDefault(): Promise<Elm327ConfigurationApplyResult> {
    const defaults = createDefaultElm327Configuration();

    return this.applyConfiguration(
      {
        echo: defaults.echo,
        lineFeeds: defaults.lineFeeds,
        headers: defaults.headers,
        spaces: defaults.spaces,
      },
      "restoring",
    );
  }
}
