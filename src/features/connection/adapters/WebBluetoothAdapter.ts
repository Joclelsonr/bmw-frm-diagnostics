import type {
  ObdAdapter,
  ObdDeviceInfo,
  ObdDisconnectListener,
} from "../types/obd.types";
import type { BluetoothProfileConfig } from "../types/bluetooth.types";

export class WebBluetoothAdapter implements ObdAdapter {
  private device: BluetoothDevice | null = null;
  private txCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;
  private rxCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;

  private readonly encoder = new TextEncoder();
  private readonly disconnectListeners = new Set<ObdDisconnectListener>();

  private pendingResolve: ((response: string) => void) | null = null;
  private pendingReject: ((error: Error) => void) | null = null;

  private pendingTimeout: number | null = null;
  private responseBuffer = "";
  private writeCompleted = false;
  private pendingResponse: string | null = null;

  private readonly responseTimeoutMs: number;
  private readonly config: BluetoothProfileConfig;

  constructor(config: BluetoothProfileConfig) {
    this.config = config;
    this.responseTimeoutMs = config.responseTimeoutMs ?? 5000;
  }

  async connect(): Promise<ObdDeviceInfo> {
    if (!("bluetooth" in navigator)) {
      throw new Error("Web Bluetooth não está disponível neste navegador.");
    }

    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [this.config.serviceUUID],
    });

    if (!device.gatt) {
      throw new Error("O dispositivo não oferece conexão GATT.");
    }

    this.device = device;

    device.addEventListener("gattserverdisconnected", this.handleDisconnect);

    try {
      const server = await device.gatt.connect();

      const service = await server.getPrimaryService(this.config.serviceUUID);

      this.txCharacteristic = await service.getCharacteristic(
        this.config.txCharacteristicUUID,
      );

      this.rxCharacteristic = await service.getCharacteristic(
        this.config.rxCharacteristicUUID,
      );

      await this.rxCharacteristic.startNotifications();

      this.rxCharacteristic.addEventListener(
        "characteristicvaluechanged",
        this.handleNotification,
      );

      if (!device.gatt.connected || this.device !== device) {
        throw new Error(
          "A conexão Bluetooth foi interrompida durante a configuração.",
        );
      }

      return {
        name: device.name ?? "Dispositivo Bluetooth",
        protocol: "Bluetooth Low Energy",
        connectionType: "bluetooth",
        isMock: false,
      };
    } catch (error) {
      this.cleanupConnection();

      throw error;
    }
  }

  async disconnect(): Promise<void> {
    this.rejectPending(new Error("Adaptador desconectado."));

    this.cleanupConnection();
  }

  async sendCommand(command: string): Promise<string> {
    const characteristic = this.txCharacteristic;

    if (!characteristic || !this.rxCharacteristic) {
      throw new Error("Adaptador Bluetooth não conectado.");
    }

    if (this.pendingResolve) {
      throw new Error("Já existe um comando aguardando resposta.");
    }

    const normalizedCommand = command.trim();

    if (!normalizedCommand) {
      throw new Error("Comando vazio.");
    }

    this.responseBuffer = "";
    this.writeCompleted = false;
    this.pendingResponse = null;

    return new Promise<string>((resolve, reject) => {
      this.pendingResolve = resolve;
      this.pendingReject = reject;

      const handleFailure = (error: unknown) => {
        // Ignora callbacks de comandos ou sessões anteriores.
        if (this.pendingResolve !== resolve) return;

        const failure =
          error instanceof Error
            ? error
            : new Error("Falha ao enviar comando Bluetooth.");

        this.rejectPending(failure);
        this.cleanupConnection();
        this.emitDisconnect(failure);
      };

      this.pendingTimeout = window.setTimeout(() => {
        handleFailure(
          new Error("Tempo esgotado aguardando resposta do ELM327."),
        );
      }, this.responseTimeoutMs);

      const payload = this.encoder.encode(`${normalizedCommand}\r`);

      characteristic
        .writeValue(payload)
        .then(() => {
          if (this.pendingResolve !== resolve) return;

          this.writeCompleted = true;

          this.tryResolvePending();
        })
        .catch(handleFailure);
    });
  }

  private readonly handleNotification = (event: Event): void => {
    const characteristic = event.target as BluetoothRemoteGATTCharacteristic;

    if (
      characteristic !== this.rxCharacteristic ||
      !characteristic.value ||
      !this.pendingResolve ||
      this.pendingResponse !== null
    ) {
      return;
    }

    const decoder = new TextDecoder("ascii");

    const chunk = decoder.decode(characteristic.value);

    this.responseBuffer += chunk;

    const promptIndex = this.responseBuffer.indexOf(">");

    if (promptIndex === -1) return;

    this.pendingResponse = this.responseBuffer.slice(0, promptIndex).trim();

    this.tryResolvePending();
  };

  private tryResolvePending(): void {
    if (
      !this.pendingResolve ||
      !this.writeCompleted ||
      this.pendingResponse === null
    ) {
      return;
    }

    this.resolvePending(this.pendingResponse);
  }

  private readonly handleDisconnect = (): void => {
    const error = new Error(
      "A conexão Bluetooth com o ELM327 foi interrompida.",
    );

    this.rejectPending(error);
    this.cleanupConnection();
    this.emitDisconnect(error);
  };

  private resolvePending(response: string): void {
    const resolve = this.pendingResolve;

    this.clearPendingCommand();

    resolve?.(response);
  }

  private rejectPending(error: Error): void {
    const reject = this.pendingReject;

    this.clearPendingCommand();

    reject?.(error);
  }

  private clearPendingCommand(): void {
    if (this.pendingTimeout !== null) {
      window.clearTimeout(this.pendingTimeout);
    }

    this.pendingTimeout = null;
    this.pendingResolve = null;
    this.pendingReject = null;

    this.writeCompleted = false;
    this.pendingResponse = null;
    this.responseBuffer = "";
  }

  onDisconnect(listener: ObdDisconnectListener): () => void {
    this.disconnectListeners.add(listener);

    return () => {
      this.disconnectListeners.delete(listener);
    };
  }

  private cleanupConnection(): void {
    const device = this.device;

    if (this.rxCharacteristic) {
      this.rxCharacteristic.removeEventListener(
        "characteristicvaluechanged",
        this.handleNotification,
      );
    }

    if (device) {
      device.removeEventListener(
        "gattserverdisconnected",
        this.handleDisconnect,
      );
    }

    this.device = null;
    this.txCharacteristic = null;
    this.rxCharacteristic = null;
    this.responseBuffer = "";

    if (device?.gatt?.connected) {
      device.gatt.disconnect();
    }
  }

  private emitDisconnect(error: Error): void {
    for (const listener of this.disconnectListeners) {
      listener(error);
    }
  }
}
