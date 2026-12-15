import { useEffect, useMemo, useRef, useState } from "react";

import { MockObdAdapter } from "../adapters/MockObdAdapter";
import { WebBluetoothAdapter } from "../adapters/WebBluetoothAdapter";

import { ELM327_BLE_PROFILE } from "../constants/bluetooth-profiles";

import { Elm327Service } from "../services/Elm327Service";

import type {
  ObdDeviceInfo,
  ObdConnectionMode,
  ObdConnectionStatus,
} from "../types/obd.types";

import type { Elm327Info, VehicleConnectionInfo } from "../types/elm327.types";

const INITIAL_VEHICLE_INFO: VehicleConnectionInfo = {
  status: "unknown",
  protocol: null,
  supportedPids: null,
  error: null,
};

export function useObdController() {
  const [mode, setMode] = useState<ObdConnectionMode>("mock");

  const [status, setStatus] = useState<ObdConnectionStatus>("disconnected");

  const [device, setDevice] = useState<ObdDeviceInfo | null>(null);

  const [elm327Info, setElm327Info] = useState<Elm327Info | null>(null);

  const [vehicleInfo, setVehicleInfo] =
    useState<VehicleConnectionInfo>(INITIAL_VEHICLE_INFO);

  const [error, setError] = useState<string | null>(null);

  const operationLock = useRef(false);

  const sessionId = useRef(0);

  const connectionReady = useRef(false);

  const isConnected = status === "connected";

  const isInitializing = status === "initializing";

  const isConnecting = status === "connecting" || isInitializing;

  const isVehicleConnected = vehicleInfo.status === "connected";

  const adapter = useMemo(() => {
    if (mode === "bluetooth") {
      return new WebBluetoothAdapter(ELM327_BLE_PROFILE);
    }

    return new MockObdAdapter();
  }, [mode]);

  const service = useMemo(() => new Elm327Service(adapter), [adapter]);

  useEffect(() => {
    const unsubscribe = adapter.onDisconnect((disconnectError) => {
      sessionId.current += 1;

      connectionReady.current = false;

      service.pauseQueue(disconnectError.message);

      setDevice(null);
      setElm327Info(null);
      setVehicleInfo(INITIAL_VEHICLE_INFO);

      setStatus("error");
      setError(disconnectError.message);
    });

    return unsubscribe;
  }, [adapter, service]);

  function resetConnectionData() {
    connectionReady.current = false;

    setDevice(null);
    setElm327Info(null);
    setVehicleInfo(INITIAL_VEHICLE_INFO);
    setError(null);
  }

  function validateSession(session: number) {
    if (session !== sessionId.current) {
      throw new Error("A sessão de conexão foi interrompida.");
    }
  }

  function ensureAvailable() {
    if (!connectionReady.current || operationLock.current) {
      throw new Error("Adaptador indisponível.");
    }
  }

  function changeMode(newMode: ObdConnectionMode) {
    if (operationLock.current || connectionReady.current || isConnecting) {
      return;
    }

    sessionId.current += 1;

    service.pauseQueue();

    setMode(newMode);

    resetConnectionData();

    setStatus("disconnected");
  }

  async function connect() {
    if (operationLock.current || connectionReady.current) {
      return;
    }

    operationLock.current = true;

    const session = ++sessionId.current;

    resetConnectionData();

    setStatus("connecting");

    try {
      await service.waitForIdle();

      validateSession(session);

      const connectedDevice = await adapter.connect();

      validateSession(session);

      service.resumeQueue();

      setDevice(connectedDevice);

      setStatus("initializing");

      const adapterInfo = await service.initialize();

      validateSession(session);

      setElm327Info(adapterInfo);

      setVehicleInfo({
        ...INITIAL_VEHICLE_INFO,
        status: "checking",
      });

      const vehicle = await service.checkVehicleConnection();

      validateSession(session);

      setVehicleInfo(vehicle);

      connectionReady.current = true;

      setStatus("connected");
    } catch (err) {
      service.pauseQueue();

      await service.waitForIdle();

      try {
        await adapter.disconnect();
      } catch {
        // Preserva o erro original.
      }

      if (session === sessionId.current) {
        resetConnectionData();

        setStatus("error");

        setError(
          err instanceof Error
            ? err.message
            : "Falha ao conectar ao adaptador OBD.",
        );
      }
    } finally {
      operationLock.current = false;
    }
  }

  async function disconnect() {
    if (operationLock.current) {
      return;
    }

    operationLock.current = true;

    const session = ++sessionId.current;

    connectionReady.current = false;

    try {
      service.pauseQueue("Adaptador sendo desconectado.");

      await service.waitForIdle();

      await adapter.disconnect();

      if (session === sessionId.current) {
        resetConnectionData();

        setStatus("disconnected");
      }
    } catch (err) {
      if (session === sessionId.current) {
        resetConnectionData();

        setStatus("error");

        setError(
          err instanceof Error
            ? err.message
            : "Falha ao desconectar o adaptador.",
        );
      }
    } finally {
      operationLock.current = false;
    }
  }

  async function checkVehicleConnection() {
    if (!connectionReady.current || operationLock.current) {
      return;
    }

    operationLock.current = true;

    const session = sessionId.current;

    setVehicleInfo({
      ...INITIAL_VEHICLE_INFO,
      status: "checking",
    });

    try {
      await service.waitForIdle();

      validateSession(session);

      const vehicle = await service.checkVehicleConnection();

      validateSession(session);

      setVehicleInfo(vehicle);

      return vehicle;
    } catch {
      // Uma sessão interrompida não deve
      // atualizar os dados do veículo.
      return;
    } finally {
      operationLock.current = false;
    }
  }

  async function initialize() {
    ensureAvailable();

    operationLock.current = true;

    const session = sessionId.current;

    connectionReady.current = false;

    setStatus("initializing");
    setElm327Info(null);
    setVehicleInfo(INITIAL_VEHICLE_INFO);
    setError(null);

    try {
      service.pauseQueue("Adaptador sendo reinicializado.");

      await service.waitForIdle();

      validateSession(session);

      service.resumeQueue();

      const info = await service.initialize();

      validateSession(session);

      setElm327Info(info);

      setVehicleInfo({
        ...INITIAL_VEHICLE_INFO,
        status: "checking",
      });

      const vehicle = await service.checkVehicleConnection();

      validateSession(session);

      setVehicleInfo(vehicle);

      connectionReady.current = true;

      setStatus("connected");

      return info;
    } catch (err) {
      service.pauseQueue();

      await service.waitForIdle();

      try {
        await adapter.disconnect();
      } catch {
        // Preserva o erro original.
      }

      if (session === sessionId.current) {
        resetConnectionData();

        setStatus("error");

        setError(
          err instanceof Error
            ? err.message
            : "Falha ao inicializar o adaptador.",
        );
      }

      throw err;
    } finally {
      operationLock.current = false;
    }
  }

  async function sendCommand(command: string) {
    ensureAvailable();

    const session = sessionId.current;

    const response = await service.sendCommand(command);

    validateSession(session);

    return response;
  }

  async function identify() {
    ensureAvailable();

    const session = sessionId.current;

    const response = await service.identify();

    validateSession(session);

    return response;
  }

  async function getVoltage() {
    ensureAvailable();

    const session = sessionId.current;

    const voltage = await service.getVoltage();

    validateSession(session);

    return voltage;
  }

  function simulateDisconnect() {
    if (adapter instanceof MockObdAdapter) {
      adapter.simulateDisconnect();
    }
  }

  return {
    mode,
    changeMode,
    status,
    device,
    error,
    elm327Info,
    vehicleInfo,
    isConnected,
    isConnecting,
    isInitializing,
    isVehicleConnected,
    connect,
    disconnect,
    initialize,
    identify,
    getVoltage,
    sendCommand,
    checkVehicleConnection,
    simulateDisconnect,
  };
}
