import type { BluetoothProfileConfig } from "../types/bluetooth.types";

export const ELM327_BLE_PROFILE: BluetoothProfileConfig = {
  serviceUUID: "0000fff0-0000-1000-8000-00805f9b34fb",
  txCharacteristicUUID: "0000fff1-0000-1000-8000-00805f9b34fb",
  rxCharacteristicUUID: "0000fff1-0000-1000-8000-00805f9b34fb",
  responseTimeoutMs: 10000,
};
