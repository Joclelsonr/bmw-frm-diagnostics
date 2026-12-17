export type ObdCommandCategory =
  | "adapter-read"
  | "vehicle-read"
  | "adapter-configuration"
  | "blocked";

export interface ObdCommandValidation {
  command: string;
  category: ObdCommandCategory;
  allowed: boolean;
  reason: string | null;
}
