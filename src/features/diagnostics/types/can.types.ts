export interface CanFrame {
  ecuId: string;
  bytes: number[];
  raw: string;
}

export interface CanParseError {
  raw: string;
  message: string;
}

export interface CanParseResult {
  frames: CanFrame[];
  errors: CanParseError[];
  messages: string[];
}
