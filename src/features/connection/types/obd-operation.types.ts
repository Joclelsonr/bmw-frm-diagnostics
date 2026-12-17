export type ObdOperationType =
  | "initialization"
  | "vehicle-check"
  | "diagnostics"
  | "live-monitoring"
  | "adapter-capabilities"
  | "terminal"
  | "bmw-discovery"
  | "bmw-diagnostics"
  | "adapter-configuration";

export interface ObdOperation {
  id: string;
  type: ObdOperationType;
  startedAt: number;
}

export interface ObdOperationLease {
  operation: Readonly<ObdOperation>;
  isActive: () => boolean;
  release: () => void;
}

export interface ObdOperationState {
  isBusy: boolean;
  activeOperation: Readonly<ObdOperation> | null;
}

export type ObdOperationListener = (state: ObdOperationState) => void;

export type ObdOperationTask<T> = (lease: ObdOperationLease) => Promise<T>;
