import type {
  ObdOperation,
  ObdOperationType,
  ObdOperationLease,
  ObdOperationState,
  ObdOperationListener,
  ObdOperationTask,
} from "../types/obd-operation.types";

export class ObdOperationManager {
  private activeOperation: Readonly<ObdOperation> | null = null;

  private readonly listeners = new Set<ObdOperationListener>();

  getState(): ObdOperationState {
    return {
      isBusy: this.activeOperation !== null,
      activeOperation: this.activeOperation,
    };
  }

  isBusy(): boolean {
    return this.activeOperation !== null;
  }

  private notify(): void {
    const state = this.getState();

    for (const listener of this.listeners) {
      try {
        listener(state);
      } catch (error) {
        console.error("[ObdOperationManager] Listener error:", error);
      }
    }
  }

  subscribe(listener: ObdOperationListener): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  isOwner(operationId: string): boolean {
    return this.activeOperation?.id === operationId;
  }

  assertOwner(operationId: string): void {
    if (!this.isOwner(operationId)) {
      throw new Error("A operação não possui uma reserva ativa do adaptador.");
    }
  }

  acquire(type: ObdOperationType): ObdOperationLease {
    if (this.activeOperation) {
      throw new Error(
        `Adaptador ocupado pela operação: ${this.activeOperation.type}.`,
      );
    }

    const operation: Readonly<ObdOperation> = Object.freeze({
      id: crypto.randomUUID(),
      type,
      startedAt: Date.now(),
    });

    this.activeOperation = operation;

    this.notify();

    return {
      operation,

      isActive: () => this.isOwner(operation.id),

      release: () => {
        this.release(operation.id);
      },
    };
  }

  private release(operationId: string): void {
    if (!this.isOwner(operationId)) {
      return;
    }

    this.activeOperation = null;

    this.notify();
  }

  invalidate(): void {
    if (!this.activeOperation) {
      return;
    }

    this.activeOperation = null;

    this.notify();
  }

  async runExclusive<T>(
    type: ObdOperationType,
    task: ObdOperationTask<T>,
  ): Promise<T> {
    const lease = this.acquire(type);

    try {
      return await task(lease);
    } finally {
      lease.release();
    }
  }
}
