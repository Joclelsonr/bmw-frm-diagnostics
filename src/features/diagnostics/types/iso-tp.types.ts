import type { CanFrame } from "./can.types";

export type IsoTpFrameType =
  | "single"
  | "first"
  | "consecutive"
  | "flow-control";

export interface IsoTpMessage {
  ecuId: string;
  type: "single" | "multi";
  payload: number[];
  totalLength: number;
  frames: CanFrame[];
}

export interface IsoTpPendingMessage {
  ecuId: string;
  totalLength: number;
  payload: number[];
  nextSequence: number;
  frames: CanFrame[];
}

export interface IsoTpParseError {
  ecuId: string;
  message: string;
  raw?: string;
}

export interface IsoTpParseResult {
  messages: IsoTpMessage[];
  errors: IsoTpParseError[];
}
