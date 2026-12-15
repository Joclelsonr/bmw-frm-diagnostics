export interface ObdQueuedCommand {
  command: string;
  resolve: (response: string) => void;
  reject: (error: Error) => void;
}

export interface ObdCommandQueueStatus {
  pending: number;
  isProcessing: boolean;
  activeCommand: string | null;
}
