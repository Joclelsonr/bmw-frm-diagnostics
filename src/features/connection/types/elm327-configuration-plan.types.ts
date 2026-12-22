import type { Elm327Configuration } from "./elm327-configuration.types";

export type Elm327ConfigurationPlanPhase = "apply" | "restore";

export interface Elm327ConfigurationPlan {
  phase: Elm327ConfigurationPlanPhase;
  source: Elm327Configuration;
  target: Elm327Configuration;
  commands: string[];
}

export interface Elm327TemporaryConfigurationPlan {
  original: Elm327Configuration;
  temporary: Elm327Configuration;
  apply: Elm327ConfigurationPlan;
  restore: Elm327ConfigurationPlan;
}
