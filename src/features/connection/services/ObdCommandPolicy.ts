import {
  ADAPTER_READ_COMMANDS,
  VEHICLE_READ_COMMANDS,
  ADAPTER_CONFIGURATION_PATTERNS,
} from "../constants/obd-command-policy";

import type {
  ObdCommandCategory,
  ObdCommandValidation,
} from "../types/obd-command-policy.types";

export class ObdCommandPolicy {
  private normalize(command: string): string {
    return command.trim().toUpperCase().replace(/ /g, "");
  }

  private classify(command: string): ObdCommandCategory {
    if (ADAPTER_READ_COMMANDS.has(command)) {
      return "adapter-read";
    }

    if (VEHICLE_READ_COMMANDS.has(command)) {
      return "vehicle-read";
    }

    const isConfiguration = ADAPTER_CONFIGURATION_PATTERNS.some((pattern) =>
      pattern.test(command),
    );

    if (isConfiguration) {
      return "adapter-configuration";
    }

    return "blocked";
  }

  validate(command: string): ObdCommandValidation {
    const createResult = (
      normalizedCommand: string,
      category: ObdCommandCategory,
      allowed: boolean,
      reason: string | null,
    ): ObdCommandValidation => ({
      command: normalizedCommand,
      category,
      allowed,
      reason,
    });

    if (!/^[A-Za-z0-9@ ]+$/.test(command)) {
      return createResult(
        command,
        "blocked",
        false,
        "O comando contém caracteres inválidos.",
      );
    }

    const normalizedCommand = this.normalize(command);

    if (!normalizedCommand) {
      return createResult(
        normalizedCommand,
        "blocked",
        false,
        "O comando não pode estar vazio.",
      );
    }

    const category = this.classify(normalizedCommand);

    switch (category) {
      case "adapter-read":
      case "vehicle-read":
        return createResult(normalizedCommand, category, true, null);

      case "adapter-configuration":
        return createResult(
          normalizedCommand,
          category,
          false,
          "Comandos de configuração são restritos aos serviços internos.",
        );

      case "blocked":
        return createResult(
          normalizedCommand,
          category,
          false,
          "Comando não autorizado pela política de segurança.",
        );
    }
  }

  isAllowed(command: string): boolean {
    return this.validate(command).allowed;
  }

  assertAllowed(command: string): string {
    const result = this.validate(command);

    if (!result.allowed) {
      throw new Error(result.reason ?? "Comando não autorizado.");
    }

    return result.command;
  }
}
