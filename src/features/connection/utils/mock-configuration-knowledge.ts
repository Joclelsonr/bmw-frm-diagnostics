import { MockObdAdapter } from "../adapters/MockObdAdapter";

import { createKnownConfigurationValue } from "./elm327-configuration-knowledge";

import type { Elm327ConfigurationKnowledge } from "../types/elm327-configuration-knowledge.types";

export function readMockConfigurationKnowledge(
  adapter: unknown,
): Elm327ConfigurationKnowledge {
  if (!(adapter instanceof MockObdAdapter)) {
    throw new Error(
      "A leitura direta da configuração é exclusiva do simulador.",
    );
  }

  const configuration = adapter.getConfiguration();

  const confirmedAt = Date.now();

  const known = <T>(value: T) =>
    createKnownConfigurationValue(value, "simulator-state", confirmedAt);

  const { can } = configuration;

  return {
    echo: known(configuration.echo),
    lineFeeds: known(configuration.lineFeeds),
    headers: known(configuration.headers),
    spaces: known(configuration.spaces),
    protocol: known(configuration.protocol),
    can: {
      transmitHeader: known(can.transmitHeader),
      receiveAddress: known(can.receiveAddress),
      autoFormatting: known(can.autoFormatting),
      flowControl: {
        automatic: known(can.flowControl.automatic),
        mode: known(can.flowControl.mode),
        header: known(can.flowControl.header),
        data: known(can.flowControl.data),
      },
    },
  };
}
