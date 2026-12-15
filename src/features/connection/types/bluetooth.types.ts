export interface BluetoothProfileConfig {
  serviceUUID: BluetoothServiceUUID;
  txCharacteristicUUID: BluetoothCharacteristicUUID;
  rxCharacteristicUUID: BluetoothCharacteristicUUID;
  responseTimeoutMs?: number;
}
