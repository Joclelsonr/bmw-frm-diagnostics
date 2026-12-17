export type Elm327Protocol =
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "A";

export type Elm327CanFlowControlMode = 0 | 1 | 2;

export interface Elm327CanFlowControl {
  automatic: boolean;
  mode: Elm327CanFlowControlMode;
  header: string | null;
  data: string | null;
}

export interface Elm327Configuration {
  echo: boolean;
  lineFeeds: boolean;
  headers: boolean;
  spaces: boolean;
  protocol: Elm327Protocol;

  can: {
    transmitHeader: string | null;
    receiveAddress: string | null;
    autoFormatting: boolean;
    flowControl: Elm327CanFlowControl;
  };
}

export interface Elm327ConfigurationPatch {
  echo?: boolean;
  lineFeeds?: boolean;
  headers?: boolean;
  spaces?: boolean;
  protocol?: Elm327Protocol;

  can?: {
    transmitHeader?: string | null;
    receiveAddress?: string | null;
    autoFormatting?: boolean;
    flowControl?: Partial<Elm327CanFlowControl>;
  };
}

export type Elm327ConfigurationStatus =
  | "unknown"
  | "default"
  | "applying"
  | "custom"
  | "restoring"
  | "error";

export interface Elm327ConfigurationState {
  status: Elm327ConfigurationStatus;
  configuration: Elm327Configuration | null;
  lastUpdatedAt: number | null;
  error: string | null;
}

export interface Elm327ConfigurationCommandResult {
  command: string;
  response: string | null;
  success: boolean;
  durationMs: number;
  error: string | null;
}

export type Elm327ConfigurationExecutor = (command: string) => Promise<string>;

export interface Elm327ConfigurationApplyResult {
  success: boolean;
  configuration: Elm327Configuration | null;
  commands: Elm327ConfigurationCommandResult[];
  startedAt: number;
  finishedAt: number;
  error: string | null;
}
