import type {
  Elm327Configuration,
  Elm327ConfigurationState,
} from "../types/elm327-configuration.types";

export function createDefaultElm327Configuration(): Elm327Configuration {
  return {
    echo: false,
    lineFeeds: false,
    headers: true,
    spaces: true,
    protocol: "0",

    can: {
      transmitHeader: null,
      receiveAddress: null,
      autoFormatting: true,

      flowControl: {
        automatic: true,
        mode: 0,
        header: null,
        data: null,
      },
    },
  };
}

export function createInitialElm327ConfigurationState(): Elm327ConfigurationState {
  return {
    status: "unknown",
    configuration: null,
    lastUpdatedAt: null,
    error: null,
  };
}

export const ELM327_FORMATTING_COMMANDS = {
  echo: {
    enabled: "ATE1",
    disabled: "ATE0",
  },

  lineFeeds: {
    enabled: "ATL1",
    disabled: "ATL0",
  },

  headers: {
    enabled: "ATH1",
    disabled: "ATH0",
  },

  spaces: {
    enabled: "ATS1",
    disabled: "ATS0",
  },
} as const;

export const ELM327_FORMATTING_KEYS = [
  "echo",
  "lineFeeds",
  "headers",
  "spaces",
] as const;
