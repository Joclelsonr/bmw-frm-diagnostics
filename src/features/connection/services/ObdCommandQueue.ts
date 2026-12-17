import type {
  ObdQueuedCommand,
  ObdCommandQueueStatus,
} from "../types/command-queue.types";
import type { ObdAdapter } from "../types/obd.types";

export class ObdCommandQueue {
  private readonly adapter: ObdAdapter;

  private readonly queue: ObdQueuedCommand[] = [];

  private isProcessing = false;

  private activeCommand: string | null = null;

  private paused = false;

  private idleResolvers: Array<() => void> = [];

  constructor(adapter: ObdAdapter) {
    this.adapter = adapter;
  }

  enqueue(command: string): Promise<string> {
    const normalizedCommand = command.trim().toUpperCase();

    if (!normalizedCommand || /[\r\n]/.test(command)) {
      return Promise.reject(new Error("Informe um comando válido."));
    }

    if (this.paused) {
      return Promise.reject(new Error("Fila de comandos indisponível."));
    }

    return new Promise<string>((resolve, reject) => {
      this.queue.push({
        command: normalizedCommand,
        resolve,
        reject,
      });

      void this.process();
    });
  }

  private async process(): Promise<void> {
    if (this.isProcessing || this.paused) {
      return;
    }

    this.isProcessing = true;

    try {
      while (this.queue.length > 0 && !this.paused) {
        const item = this.queue.shift();

        if (!item) {
          continue;
        }

        this.activeCommand = item.command;

        try {
          const response = await this.adapter.sendCommand(item.command);

          item.resolve(response);
        } catch (error) {
          const commandError =
            error instanceof Error
              ? error
              : new Error("Falha ao executar comando.");

          item.reject(commandError);

          this.pause(commandError.message);
        } finally {
          this.activeCommand = null;
        }
      }
    } finally {
      this.isProcessing = false;

      const resolvers = this.idleResolvers.splice(0);

      for (const resolve of resolvers) {
        resolve();
      }
    }
  }

  pause(reason = "Fila de comandos interrompida."): void {
    this.paused = true;

    this.clear(reason);
  }

  isPaused(): boolean {
    return this.paused;
  }

  resume(): void {
    this.paused = false;

    void this.process();
  }

  clear(reason = "Comando cancelado."): void {
    const error = new Error(reason);

    while (this.queue.length > 0) {
      const item = this.queue.shift();

      item?.reject(error);
    }
  }

  waitForIdle(): Promise<void> {
    if (!this.isProcessing) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      this.idleResolvers.push(resolve);
    });
  }

  getStatus(): ObdCommandQueueStatus {
    return {
      pending: this.queue.length,
      isProcessing: this.isProcessing,
      activeCommand: this.activeCommand,
    };
  }
}
