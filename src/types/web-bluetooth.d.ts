type BluetoothServiceUUID = string | number;
type BluetoothCharacteristicUUID = string | number;

interface BluetoothRequestDeviceOptions {
  acceptAllDevices?: boolean;
  filters?: Array<{
    name?: string;
    namePrefix?: string;
    services?: BluetoothServiceUUID[];
  }>;
  optionalServices?: BluetoothServiceUUID[];
}

interface Bluetooth {
  requestDevice(
    options: BluetoothRequestDeviceOptions,
  ): Promise<BluetoothDevice>;
}

interface BluetoothDevice extends EventTarget {
  readonly id: string;
  readonly name?: string;
  readonly gatt: BluetoothRemoteGATTServer | null;
}

interface BluetoothRemoteGATTServer {
  readonly connected: boolean;

  connect(): Promise<BluetoothRemoteGATTServer>;

  disconnect(): void;

  getPrimaryService(
    service: BluetoothServiceUUID,
  ): Promise<BluetoothRemoteGATTService>;
}

interface BluetoothRemoteGATTService {
  getCharacteristic(
    characteristic: BluetoothCharacteristicUUID,
  ): Promise<BluetoothRemoteGATTCharacteristic>;
}

interface BluetoothRemoteGATTCharacteristic extends EventTarget {
  readonly value: DataView | null;

  writeValue(value: BufferSource): Promise<void>;

  startNotifications(): Promise<BluetoothRemoteGATTCharacteristic>;
}

interface Navigator {
  readonly bluetooth: Bluetooth;
}
