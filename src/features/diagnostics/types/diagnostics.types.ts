import type { CanFrame } from "./can.types";
import type { IsoTpMessage } from "./iso-tp.types";

export type ObdCommandExecutor = (command: string) => Promise<string>;

export type DiagnosticErrorStage =
  | "transport"
  | "adapter"
  | "can"
  | "iso-tp"
  | "parser"
  | "discovery";

export interface DiagnosticError {
  command: string;
  stage: DiagnosticErrorStage;
  message: string;
  ecuId?: string;
}

export interface DiagnosticResult<T> {
  command: string;
  success: boolean;
  data: T[];
  errors: DiagnosticError[];
  messages: string[];
  rawResponse: string;
  timestamp: number;
  durationMs: number;
}

export interface DiagnosticBatchResult<T> {
  success: boolean;
  data: T[];
  errors: DiagnosticError[];
  results: DiagnosticResult<T>[];
}

export interface DiagnosticTransportResult {
  command: string;
  rawResponse: string;
  frames: CanFrame[];
  messages: IsoTpMessage[];
  adapterMessages: string[];
  errors: DiagnosticError[];
}

export interface DiagnosticParserResult<T> {
  data: T[];
  errors: {
    ecuId: string;
    message: string;
  }[];
}
