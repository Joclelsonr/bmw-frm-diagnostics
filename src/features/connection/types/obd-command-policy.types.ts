export type ObdCommandCategory =
  | "adapter-read"
  | "vehicle-read"
  | "adapter-configuration"
  | "blocked";

export type ObdCommandScope = "read-only" | "adapter-configuration";

export interface ObdCommandValidation {
  command: string;
  category: ObdCommandCategory;
  scope: ObdCommandScope;
  allowed: boolean;
  reason: string | null;
}
