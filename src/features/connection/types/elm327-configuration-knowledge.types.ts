import type {
  Elm327Protocol,
  Elm327Configuration,
  Elm327CanFlowControlMode,
} from "./elm327-configuration.types";

export type Elm327ConfigurationEvidence =
  | "command-acknowledged"
  | "adapter-reported"
  | "simulator-state";

export interface Elm327UnknownValue {
  status: "unknown";
  reason: string | null;
}

export interface Elm327KnownValue<T> {
  status: "known";
  value: T;
  evidence: Elm327ConfigurationEvidence;
  confirmedAt: number;
}

export type Elm327ConfigurationValue<T> =
  | Elm327UnknownValue
  | Elm327KnownValue<T>;

export interface Elm327CanFlowControlKnowledge {
  automatic: Elm327ConfigurationValue<boolean>;
  mode: Elm327ConfigurationValue<Elm327CanFlowControlMode>;
  header: Elm327ConfigurationValue<string | null>;
  data: Elm327ConfigurationValue<string | null>;
}

export interface Elm327CanConfigurationKnowledge {
  transmitHeader: Elm327ConfigurationValue<string | null>;
  receiveAddress: Elm327ConfigurationValue<string | null>;
  autoFormatting: Elm327ConfigurationValue<boolean>;
  flowControl: Elm327CanFlowControlKnowledge;
}

export interface Elm327ConfigurationKnowledge {
  echo: Elm327ConfigurationValue<boolean>;
  lineFeeds: Elm327ConfigurationValue<boolean>;
  headers: Elm327ConfigurationValue<boolean>;
  spaces: Elm327ConfigurationValue<boolean>;
  protocol: Elm327ConfigurationValue<Elm327Protocol>;
  can: Elm327CanConfigurationKnowledge;
}

export interface Elm327ConfigurationTrackingState {
  desired: Elm327Configuration;
  knowledge: Elm327ConfigurationKnowledge;
}
