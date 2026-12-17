import {
  ADAPTER_READ_COMMANDS,
  VEHICLE_READ_COMMANDS,
  ADAPTER_CONFIGURATION_COMMANDS,
  ADAPTER_CONFIGURATION_PATTERNS,
} from "../constants/obd-command-policy";

import type {
  ObdCommandScope,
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

    if (ADAPTER_CONFIGURATION_COMMANDS.has(command)) {
      return "adapter-configuration";
    }

    const isConfiguration = ADAPTER_CONFIGURATION_PATTERNS.some((pattern) =>
      pattern.test(command),
    );

    if (isConfiguration) {
      return "adapter-configuration";
    }

    return "blocked";
  }

  validate(
    command: string,
    scope: ObdCommandScope = "read-only",
  ): ObdCommandValidation {
    const createResult = (
      normalizedCommand: string,
      category: ObdCommandCategory,
      allowed: boolean,
      reason: string | null,
    ): ObdCommandValidation => ({
      command: normalizedCommand,
      category,
      scope,
      allowed,
      reason,
    });

    if (!command.trim()) {
      return createResult(
        command,
        "blocked",
        false,
        "O comando não pode estar vazio.",
      );
    }

    if (/[^A-Za-z0-9@ ]/.test(command)) {
      return createResult(
        command,
        "blocked",
        false,
        "O comando contém caracteres inválidos.",
      );
    }

    const normalizedCommand = this.normalize(command);

    const category = this.classify(normalizedCommand);

    switch (scope) {
      case "read-only": {
        if (category === "adapter-read" || category === "vehicle-read") {
          return createResult(normalizedCommand, category, true, null);
        }

        if (category === "adapter-configuration") {
          return createResult(
            normalizedCommand,
            category,
            false,
            "Comandos de configuração são restritos aos serviços internos.",
          );
        }

        break;
      }

      case "adapter-configuration": {
        if (
          category === "adapter-configuration" &&
          ADAPTER_CONFIGURATION_COMMANDS.has(normalizedCommand)
        ) {
          return createResult(normalizedCommand, category, true, null);
        }

        return createResult(
          normalizedCommand,
          category,
          false,
          "Comando não autorizado para configuração do adaptador.",
        );
      }

      default:
        return createResult(
          normalizedCommand,
          category,
          false,
          "Contexto de autorização inválido.",
        );
    }

    return createResult(
      normalizedCommand,
      category,
      false,
      "Comando não autorizado pela política de segurança.",
    );
  }

  isAllowed(command: string, scope: ObdCommandScope = "read-only"): boolean {
    return this.validate(command, scope).allowed;
  }

  assertAllowed(command: string, scope: ObdCommandScope = "read-only"): string {
    const result = this.validate(command, scope);

    if (!result.allowed) {
      throw new Error(result.reason ?? "Comando não autorizado.");
    }

    return result.command;
  }
}
