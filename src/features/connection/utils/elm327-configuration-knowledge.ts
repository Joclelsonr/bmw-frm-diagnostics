import { createDefaultElm327Configuration } from "../constants/elm327-configuration";

import type {
  Elm327KnownValue,
  Elm327UnknownValue,
  Elm327ConfigurationValue,
  Elm327ConfigurationEvidence,
  Elm327ConfigurationKnowledge,
  Elm327ConfigurationTrackingState,
} from "../types/elm327-configuration-knowledge.types";
import type { Elm327Configuration } from "../types/elm327-configuration.types";

export function createUnknownConfigurationValue(
  reason: string | null = null,
): Elm327UnknownValue {
  return {
    status: "unknown",
    reason,
  };
}

export function createKnownConfigurationValue<T>(
  value: T,
  evidence: Elm327ConfigurationEvidence,
  confirmedAt: number = Date.now(),
): Elm327KnownValue<T> {
  return {
    status: "known",
    value: structuredClone(value),
    evidence,
    confirmedAt,
  };
}

export function isKnownConfigurationValue<T>(
  configuration: Elm327ConfigurationValue<T>,
): configuration is Elm327KnownValue<T> {
  return configuration.status === "known";
}

export function createUnknownConfigurationKnowledge(
  reason: string | null = null,
): Elm327ConfigurationKnowledge {
  const unknown = () => createUnknownConfigurationValue(reason);

  return {
    echo: unknown(),
    lineFeeds: unknown(),
    headers: unknown(),
    spaces: unknown(),
    protocol: unknown(),
    can: {
      transmitHeader: unknown(),
      receiveAddress: unknown(),
      autoFormatting: unknown(),
      flowControl: {
        automatic: unknown(),
        mode: unknown(),
        header: unknown(),
        data: unknown(),
      },
    },
  };
}

export function createConfigurationTrackingState(
  desired: Elm327Configuration = createDefaultElm327Configuration(),
): Elm327ConfigurationTrackingState {
  return {
    desired: structuredClone(desired),
    knowledge: createUnknownConfigurationKnowledge(
      "Configuração ainda não confirmada.",
    ),
  };
}

export function createInitializedConfigurationKnowledge(
  confirmedAt: number = Date.now(),
): Elm327ConfigurationKnowledge {
  const knowledge = createUnknownConfigurationKnowledge(
    "Configuração não confirmada pela inicialização.",
  );

  const known = <T>(value: T) =>
    createKnownConfigurationValue(value, "command-acknowledged", confirmedAt);

  return {
    ...knowledge,
    echo: known(false),
    lineFeeds: known(false),
    headers: known(true),
    spaces: known(true),
    protocol: known<"0">("0"),
  };
}

export function getConfigurationKnowledgeValues(
  knowledge: Elm327ConfigurationKnowledge,
): Elm327ConfigurationValue<unknown>[] {
  return [
    knowledge.echo,
    knowledge.lineFeeds,
    knowledge.headers,
    knowledge.spaces,
    knowledge.protocol,

    knowledge.can.transmitHeader,
    knowledge.can.receiveAddress,
    knowledge.can.autoFormatting,

    knowledge.can.flowControl.automatic,
    knowledge.can.flowControl.mode,
    knowledge.can.flowControl.header,
    knowledge.can.flowControl.data,
  ];
}

export function isConfigurationFullyKnown(
  knowledge: Elm327ConfigurationKnowledge,
): boolean {
  return getConfigurationKnowledgeValues(knowledge).every(
    isKnownConfigurationValue,
  );
}

export function getConfigurationKnowledgeSummary(
  knowledge: Elm327ConfigurationKnowledge,
) {
  const values = getConfigurationKnowledgeValues(knowledge);
  const total = values.length;
  const known = values.filter(isKnownConfigurationValue).length;

  return {
    total,
    known,
    unknown: total - known,
    complete: known === total,
  };
}

export function invalidateConfigurationKnowledge(
  state: Elm327ConfigurationTrackingState,
  reason: string,
): Elm327ConfigurationTrackingState {
  return {
    desired: structuredClone(state.desired),
    knowledge: createUnknownConfigurationKnowledge(reason),
  };
}

export function getKnownConfiguration(
  knowledge: Elm327ConfigurationKnowledge,
): Elm327Configuration | null {
  const { echo, lineFeeds, headers, spaces, protocol, can } = knowledge;

  const { transmitHeader, receiveAddress, autoFormatting, flowControl } = can;

  const { automatic, mode, header, data } = flowControl;

  if (
    !isKnownConfigurationValue(echo) ||
    !isKnownConfigurationValue(lineFeeds) ||
    !isKnownConfigurationValue(headers) ||
    !isKnownConfigurationValue(spaces) ||
    !isKnownConfigurationValue(protocol) ||
    !isKnownConfigurationValue(transmitHeader) ||
    !isKnownConfigurationValue(receiveAddress) ||
    !isKnownConfigurationValue(autoFormatting) ||
    !isKnownConfigurationValue(automatic) ||
    !isKnownConfigurationValue(mode) ||
    !isKnownConfigurationValue(header) ||
    !isKnownConfigurationValue(data)
  ) {
    return null;
  }

  return {
    echo: echo.value,
    lineFeeds: lineFeeds.value,
    headers: headers.value,
    spaces: spaces.value,
    protocol: protocol.value,

    can: {
      transmitHeader: transmitHeader.value,
      receiveAddress: receiveAddress.value,
      autoFormatting: autoFormatting.value,

      flowControl: {
        automatic: automatic.value,
        mode: mode.value,
        header: header.value,
        data: data.value,
      },
    },
  };
}
