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
