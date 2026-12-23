import { useEffect, useMemo, useRef, useState } from "react";

import { ELM327_BLE_PROFILE } from "../constants/bluetooth-profiles";

import { Elm327Service } from "../services/Elm327Service";
import { MockObdAdapter } from "../adapters/MockObdAdapter";
import { ObdCommandPolicy } from "../services/ObdCommandPolicy";
import { WebBluetoothAdapter } from "../adapters/WebBluetoothAdapter";
import { ObdOperationManager } from "../services/ObdOperationManager";
import { Elm327ConfigurationService } from "../services/Elm327ConfigurationService";

import type {
  ObdDeviceInfo,
  ObdConnectionMode,
  ObdConnectionStatus,
} from "../types/obd.types";
import type { MockObdFault } from "../types/mock-obd.types";
import type { ObdOperationType } from "../types/obd-operation.types";
import type { Elm327Info, VehicleConnectionInfo } from "../types/elm327.types";
import type { Elm327ConfigurationPatch } from "../types/elm327-configuration.types";

type CommandExecutor = (command: string) => Promise<string>;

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
  const [manager] = useState(() => new ObdOperationManager());
  const [commandPolicy] = useState(() => new ObdCommandPolicy());
  const [operationState, setOperationState] = useState(() =>
    manager.getState(),
  );

  useEffect(() => manager.subscribe(setOperationState), [manager]);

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
      manager.invalidate();

      setDevice(null);
      setElm327Info(null);
      setVehicleInfo(INITIAL_VEHICLE_INFO);

      setStatus("error");
      setError(disconnectError.message);
    });

    return unsubscribe;
  }, [adapter, service, manager]);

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

  function invalidateConnection(session: number, message: string): void {
    if (session !== sessionId.current) {
      return;
    }

    connectionReady.current = false;

    sessionId.current += 1;

    service.pauseQueue(message);

    setVehicleInfo(INITIAL_VEHICLE_INFO);

    setStatus("error");

    setError(message);
  }

  function changeMode(newMode: ObdConnectionMode) {
    if (
      operationLock.current ||
      manager.isBusy() ||
      connectionReady.current ||
      isConnecting
    ) {
      return;
    }

    sessionId.current += 1;

    service.pauseQueue();
    manager.invalidate();

    setMode(newMode);

    resetConnectionData();

    setStatus("disconnected");
  }

  async function connect() {
    if (operationLock.current || manager.isBusy() || connectionReady.current) {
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
      manager.invalidate();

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
    if (!connectionReady.current || operationLock.current || manager.isBusy()) {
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
    } catch (err) {
      if (session === sessionId.current && service.isQueuePaused()) {
        connectionReady.current = false;
        sessionId.current += 1;
        setVehicleInfo(INITIAL_VEHICLE_INFO);
        setStatus("error");
        setError(err instanceof Error ? err.message : "Falha de comunicação.");
      }
      // Uma sessão interrompida não deve
      // atualizar os dados do veículo.
      return;
    } finally {
      operationLock.current = false;
    }
  }

  async function initialize() {
    ensureAvailable();
    if (manager.isBusy()) throw new Error("Adaptador ocupado.");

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

  async function executeExclusiveOperation<T>(
    type: ObdOperationType,
    task: (context: {
      send: CommandExecutor;
      configure: CommandExecutor;
      validate: () => void;
      session: number;
    }) => Promise<T>,
  ): Promise<T> {
    ensureAvailable();

    const session = sessionId.current;

    return manager.runExclusive(type, async (lease) => {
      let acceptingCommands = true;

      const validate = () => {
        if (!acceptingCommands) {
          throw new Error("Operação encerrada.");
        }

        validateSession(session);

        ensureAvailable();

        manager.assertOwner(lease.operation.id);

        if (service.isQueuePaused()) {
          throw new Error("Fila pausada. Reconecte o adaptador.");
        }
      };

      const send: CommandExecutor = async (command) => {
        validate();

        const validatedCommand = commandPolicy.assertAllowed(
          command,
          "read-only",
        );

        const response = await service.sendCommand(validatedCommand);

        validate();

        return response;
      };

      const configure: CommandExecutor = async (command) => {
        validate();

        if (!(adapter instanceof MockObdAdapter)) {
          throw new Error(
            "Configuração temporária disponível somente no simulador.",
          );
        }

        const validatedCommand = commandPolicy.assertAllowed(
          command,
          "adapter-configuration",
        );

        const response = await service.sendCommand(validatedCommand);

        validate();

        return response;
      };

      try {
        await service.waitForIdle();

        validate();

        const result = await task({
          send,
          configure,
          validate,
          session,
        });

        validate();

        return result;
      } finally {
        acceptingCommands = false;

        await service.waitForIdle();

        if (session === sessionId.current && service.isQueuePaused()) {
          invalidateConnection(
            session,
            "Comunicação interrompida. Desconecte e reconecte o adaptador.",
          );
        }
      }
    });
  }

  async function runExclusiveOperation<T>(
    type: ObdOperationType,
    task: (send: CommandExecutor) => Promise<T>,
  ): Promise<T> {
    return executeExclusiveOperation(type, ({ send }) => task(send));
  }

  async function runWithTemporaryConfiguration<T>(
    patch: Elm327ConfigurationPatch,
    task: (send: CommandExecutor) => Promise<T>,
  ): Promise<T> {
    if (!(adapter instanceof MockObdAdapter)) {
      throw new Error("Operação disponível somente no simulador.");
    }

    return executeExclusiveOperation(
      "adapter-configuration",
      async ({ send, configure, validate, session }) => {
        const configurationService = new Elm327ConfigurationService(configure);
        validate();
        configurationService.synchronizeFromSimulator(adapter);
        validate();

        const originalConfiguration =
          configurationService.getState().configuration;

        if (originalConfiguration === null) {
          throw new Error(
            "Não foi possível confirmar a configuração original do simulador.",
          );
        }

        let configurationApplied = false;
        let acceptingTaskCommands = false;

        const taskSend: CommandExecutor = async (command) => {
          if (!acceptingTaskCommands) {
            throw new Error("Executor temporário indisponível.");
          }
          return send(command);
        };

        try {
          validate();

          const applied = await configurationService.apply(patch);
          if (!applied.success) {
            throw new Error(
              applied.error ?? "Falha ao aplicar configuração temporária.",
            );
          }

          configurationApplied = true;
          validate();
          acceptingTaskCommands = true;

          return await task(taskSend);
        } finally {
          acceptingTaskCommands = false;

          await service.waitForIdle();

          if (session !== sessionId.current) {
            configurationService.invalidate();

            throw new Error(
              "Sessão interrompida durante a configuração temporária.",
            );
          }

          if (configurationService.getState().status === "error") {
            const message =
              "Configuração do ELM327 desconhecida. " +
              "Desconecte e reconecte o adaptador.";

            configurationService.invalidate(message);

            invalidateConnection(session, message);

            throw new Error(message);
          }

          if (configurationApplied) {
            try {
              validate();

              const restored = await configurationService.apply({
                echo: originalConfiguration.echo,
                lineFeeds: originalConfiguration.lineFeeds,
                headers: originalConfiguration.headers,
                spaces: originalConfiguration.spaces,
              });

              if (!restored.success) {
                throw new Error(
                  restored.error ?? "Falha ao restaurar configuração.",
                );
              }

              validate();
            } catch (error) {
              const message =
                error instanceof Error ? error.message : "Falha desconhecida.";

              configurationService.invalidate(message);

              const recoveryError =
                `Falha na restauração do ELM327: ${message}. ` +
                "Desconecte e reconecte o adaptador.";

              invalidateConnection(session, recoveryError);

              throw new Error(recoveryError, {
                cause: error,
              });
            }
          }
        }
      },
    );
  }

  async function sendCommand(command: string) {
    return runExclusiveOperation("terminal", (send) => send(command));
  }

  async function identify() {
    return runExclusiveOperation("adapter-capabilities", async (send) => {
      const response = await send("ATI");
      return response.replace(/^ATI\s*/i, "").trim();
    });
  }

  async function getVoltage() {
    return runExclusiveOperation("adapter-capabilities", async (send) => {
      const response = await send("ATRV");
      const match = response.match(/(\d+(?:\.\d+)?)\s*V/i);
      if (!match)
        throw new Error(`Não foi possível interpretar a tensão: ${response}`);
      return Number(match[1]);
    });
  }

  async function testCanCommunication() {
    if (!(adapter instanceof WebBluetoothAdapter)) {
      throw new Error("Este teste é exclusivo do adaptador Bluetooth.");
    }

    return executeExclusiveOperation(
      "adapter-configuration",
      async ({ send, validate, session }) => {
        const results: {
          command: string;
          response: string;
        }[] = [];

        async function execute(command: string) {
          validate();

          const response = await service.sendCommand(command);

          validate();

          results.push({ command, response });

          console.log(`[CAN TEST] ${command}:`, response);

          return response;
        }

        async function configure(
          command: "ATSP6" | "ATSH7E0" | "ATCRA7E8" | "ATSH7DF" | "ATSH7E4",
        ) {
          const response = await execute(command);

          const normalized = response
            .replace(/>/g, "")
            .replace(/\s/g, "")
            .toUpperCase();

          if (normalized !== "OK") {
            throw new Error(`Comando ${command} não confirmado: ${response}`);
          }
        }

        let configurationAttempted = false;

        try {
          const original = await send("0100");

          results.push({
            command: "0100 (original)",
            response: original,
          });

          console.log("[CAN TEST] Original:", original);

          if (!/\b7E8\s+06\s+41\s+00\b/i.test(original)) {
            throw new Error("A ECU 7E8 não respondeu ao teste inicial.");
          }

          configurationAttempted = true;

          // await configure("ATSP6");
          // await configure("ATSH7E0");
          // await configure("ATSP6");
          // await configure("ATSH7DF");
          await configure("ATSP6");
          await configure("ATSH7E4");
          // await configure("ATCRA7E8");

          const directed = await send("0100");

          results.push({
            command: "0100 (direcionado)",
            response: directed,
          });

          console.log("[CAN TEST] Direcionado:", directed);

          // const success =
          //   /\b7E8\s+06\s+41\s+00\b/i.test(directed) &&
          //   !/\b7EC\b/i.test(directed);

          const success =
            /\b7EC\s+06\s+41\s+00\b/i.test(directed) &&
            !/\b7E8\b/i.test(directed);

          return {
            success,
            original,
            directed,
            results,
          };
        } finally {
          if (configurationAttempted) {
            try {
              validate();

              const info = await service.initialize();

              validate();

              const vehicle = await service.checkVehicleConnection();

              validate();

              if (vehicle.status !== "connected") {
                throw new Error("Comunicação convencional não restabelecida.");
              }

              const restored = await send("0100");

              results.push({
                command: "0100 (restaurado)",
                response: restored,
              });

              console.log("[CAN TEST] Restaurado:", restored);

              if (
                !/\b7E8\s+06\s+41\s+00\b/i.test(restored) ||
                !/\b7EC\s+06\s+41\s+00\b/i.test(restored)
              ) {
                throw new Error("A resposta original não foi restabelecida.");
              }

              setElm327Info(info);
              setVehicleInfo(vehicle);

              console.log("[CAN TEST] Configuração restaurada.");
            } catch (error) {
              const message =
                "Falha na restauração do ELM327. " +
                "Desconecte e reconecte o adaptador.";

              invalidateConnection(session, message);

              throw new Error(message, {
                cause: error,
              });
            }
          }
        }
      },
    );
  }

  async function testFrmCommunication() {
    if (!(adapter instanceof WebBluetoothAdapter)) {
      throw new Error("Este teste é exclusivo do adaptador Bluetooth.");
    }

    return executeExclusiveOperation(
      "adapter-configuration",
      async ({ send, validate, session }) => {
        const results: {
          command: string;
          response: string;
        }[] = [];

        type FrmTestCommand =
          | "ATSP6"
          | "ATSH6F1"
          | "ATCRA672"
          | "ATCAF0"
          | "ATCFC0"
          | "72021A8000000000";

        async function execute(command: FrmTestCommand) {
          validate();

          const response = await service.sendCommand(command);

          validate();

          results.push({ command, response });

          console.log(`[FRM TEST] ${command}:`, response);

          return response;
        }

        async function configure(
          command: Exclude<FrmTestCommand, "72021A8000000000">,
        ) {
          const response = await execute(command);

          const normalized = response
            .replace(/>/g, "")
            .replace(/\s/g, "")
            .toUpperCase();

          if (normalized !== "OK") {
            throw new Error(`Comando ${command} não confirmado: ${response}`);
          }
        }

        let configurationAttempted = false;

        try {
          const original = await send("0100");

          results.push({
            command: "0100 (original)",
            response: original,
          });

          console.log("[FRM TEST] Original:", original);

          if (
            !/\b7E8\s+06\s+41\s+00\b/i.test(original) ||
            !/\b7EC\s+06\s+41\s+00\b/i.test(original)
          ) {
            throw new Error("Comunicação OBD-II inicial não confirmada.");
          }

          configurationAttempted = true;

          await configure("ATSP6");
          await configure("ATCFC0");
          await configure("ATSH6F1");
          await configure("ATCRA672");
          await configure("ATCAF0");

          const response = await execute("72021A8000000000");

          const hasResponse = /\b672\s+/i.test(response);

          console.log("[FRM TEST] Resposta:", response);
          console.log("[FRM TEST] Resposta CAN 672:", hasResponse);

          return {
            hasResponse,
            response,
            results,
          };
        } finally {
          if (configurationAttempted) {
            try {
              validate();

              const info = await service.initialize();

              validate();

              const vehicle = await service.checkVehicleConnection();

              validate();

              if (vehicle.status !== "connected") {
                throw new Error("Comunicação convencional não restabelecida.");
              }

              const restored = await send("0100");

              results.push({
                command: "0100 (restaurado)",
                response: restored,
              });

              console.log("[FRM TEST] Restaurado:", restored);

              if (
                !/\b7E8\s+06\s+41\s+00\b/i.test(restored) ||
                !/\b7EC\s+06\s+41\s+00\b/i.test(restored)
              ) {
                throw new Error("A resposta original não foi restabelecida.");
              }

              setElm327Info(info);
              setVehicleInfo(vehicle);

              console.log("[FRM TEST] Configuração restaurada.");
            } catch (error) {
              console.error("[FRM TEST] Causa da restauração:", error);

              const message =
                "Falha na restauração do ELM327. " +
                "Desconecte e reconecte o adaptador.";

              invalidateConnection(session, message);

              throw new Error(message, {
                cause: error,
              });
            }
          }
        }
      },
    );
  }

  async function testTemporaryConfiguration(simulateTaskError = false) {
    return runWithTemporaryConfiguration(
      {
        headers: false,
        spaces: false,
      },
      async (send) => {
        const response = await send("010C");

        if (simulateTaskError) {
          throw new Error("Falha simulada durante a operação.");
        }

        return response;
      },
    );
  }

  async function testConfigurationFailure(
    fault: MockObdFault,
  ): Promise<string> {
    if (!(adapter instanceof MockObdAdapter)) {
      throw new Error("Teste disponível somente no simulador.");
    }

    ensureAvailable();

    if (manager.isBusy()) {
      throw new Error("Adaptador ocupado.");
    }

    const allowedCommands = new Set(["ATH0", "ATS0", "ATH1", "ATS1", "010C"]);

    if (!allowedCommands.has(fault.command)) {
      throw new Error("Comando não autorizado para injeção de falha.");
    }

    adapter.injectFault(fault);

    try {
      return await testTemporaryConfiguration();
    } finally {
      adapter.clearFault();
    }
  }

  function simulateDisconnect() {
    if (adapter instanceof MockObdAdapter) {
      adapter.simulateDisconnect();
    }
  }

  return {
    mode,
    error,
    status,
    device,
    elm327Info,
    vehicleInfo,
    isConnected,
    isConnecting,
    isInitializing,
    isVehicleConnected,
    connect,
    identify,
    disconnect,
    initialize,
    changeMode,
    getVoltage,
    sendCommand,
    simulateDisconnect,
    testFrmCommunication,
    testCanCommunication,
    runExclusiveOperation,
    checkVehicleConnection,
    testConfigurationFailure,
    testTemporaryConfiguration,
    isOperationBusy: operationState.isBusy || isConnecting,
    activeOperation: operationState.activeOperation,
  };
}
