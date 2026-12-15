export type ObdConnectionMode = "mock" | "bluetooth";

export type ObdConnectionStatus =
  | "disconnected"
  | "connecting"
  | "initializing"
  | "connected"
  | "error";

export type ObdDisconnectListener = (error: Error) => void;

export interface ObdDeviceInfo {
  name: string;
  protocol: string;
  connectionType: "bluetooth" | "usb" | "simulated";
  isMock: boolean;
}

export interface ObdAdapter {
  connect(): Promise<ObdDeviceInfo>;
  disconnect(): Promise<void>;
  sendCommand(command: string): Promise<string>;
  onDisconnect(listener: ObdDisconnectListener): () => void;
}
