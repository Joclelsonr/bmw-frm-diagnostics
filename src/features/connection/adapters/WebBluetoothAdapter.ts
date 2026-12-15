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
    if (!this.txCharacteristic || !this.rxCharacteristic) {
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

    return new Promise<string>((resolve, reject) => {
      this.pendingResolve = resolve;
      this.pendingReject = reject;

      this.pendingTimeout = window.setTimeout(() => {
        this.rejectPending(
          new Error("Tempo esgotado aguardando resposta do ELM327."),
        );
      }, this.responseTimeoutMs);

      const payload = this.encoder.encode(`${normalizedCommand}\r`);

      this.txCharacteristic!.writeValue(payload).catch((error: unknown) => {
        this.rejectPending(
          error instanceof Error
            ? error
            : new Error("Falha ao enviar comando Bluetooth."),
        );
      });
    });
  }

  private readonly handleNotification = (event: Event): void => {
    const characteristic = event.target as BluetoothRemoteGATTCharacteristic;

    if (!characteristic.value) return;

    const decoder = new TextDecoder("ascii");

    const chunk = decoder.decode(characteristic.value);

    this.responseBuffer += chunk;

    if (this.responseBuffer.includes(">")) {
      const response = this.responseBuffer.replace(">", "").trim();

      this.resolvePending(response);
    }
  };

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
