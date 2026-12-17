import { useEffect, useRef, useState } from "react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";
import { ObdDiagnosticsService } from "../services/ObdDiagnosticsService";

import type {
  DiagnosticOperation,
  VehicleDiagnosticsState,
} from "../types/vehicle-diagnostics.types";
import type { ObdPidKey } from "../types/pid.types";
import type { ObdPidReading } from "../types/pid.types";
import type { DiagnosticError } from "../types/diagnostics.types";
import type { DiagnosticBatchResult } from "../types/diagnostics.types";

function createInitialState(): VehicleDiagnosticsState {
  return {
    data: {
      vin: [],
      readings: [],
      dtcs: [],
      supportedPids: [],
    },

    timestamps: {
      vin: null,
      sensors: null,
      faults: null,
      supportedPids: null,
    },

    activeOperation: null,

    errors: [],
  };
}

export function useVehicleDiagnostics() {
  const { mode, isConnected, isVehicleConnected, runExclusiveOperation } =
    useObdConnection();
  const [state, setState] =
    useState<VehicleDiagnosticsState>(createInitialState);

  const operationLock = useRef(false);
  const sessionId = useRef(0);

  const isLoading = state.activeOperation !== null;

  const canDiagnose = isConnected && isVehicleConnected;

  useEffect(() => {
    sessionId.current += 1;

    operationLock.current = false;

    setState(createInitialState());

    return () => {
      sessionId.current += 1;
    };
  }, [mode, isConnected, isVehicleConnected]);

  function isCurrentSession(session: number): boolean {
    return session === sessionId.current;
  }

  function validateSession(session: number): void {
    if (!isCurrentSession(session)) {
      throw new Error("Sessão de diagnóstico interrompida.");
    }
  }

  function appendErrors(errors: DiagnosticError[]): void {
    if (errors.length === 0) {
      return;
    }

    setState((previous) => ({
      ...previous,
      errors: [...previous.errors, ...errors],
    }));
  }

  async function execute<T>(
    operation: DiagnosticOperation,
    task: (service: ObdDiagnosticsService, session: number) => Promise<T>,
  ): Promise<T | null> {
    if (!canDiagnose || operationLock.current) {
      return null;
    }

    operationLock.current = true;

    const session = sessionId.current;

    setState((previous) => ({
      ...previous,
      activeOperation: operation,

      errors: operation === "live-sensors" ? previous.errors : [],
    }));

    try {
      return await runExclusiveOperation(
        operation === "live-sensors" ? "live-monitoring" : "diagnostics",
        async (send) => {
          const service = new ObdDiagnosticsService(async (command) => {
            validateSession(session);
            const response = await send(command);
            validateSession(session);
            return response;
          });
          const result = await task(service, session);
          validateSession(session);
          return result;
        },
      );
    } catch (error) {
      if (!isCurrentSession(session)) {
        return null;
      }

      if (operation === "live-sensors") {
        throw error;
      }

      appendErrors([
        {
          command: operation,
          stage: "transport",
          message:
            error instanceof Error
              ? error.message
              : "Falha ao executar diagnóstico.",
        },
      ]);

      return null;
    } finally {
      if (isCurrentSession(session)) {
        operationLock.current = false;

        setState((previous) => ({
          ...previous,
          activeOperation: null,
        }));
      }
    }
  }

  async function fetchVin(
    service: ObdDiagnosticsService,
    session: number,
  ): Promise<boolean> {
    validateSession(session);

    const result = await service.readVin();

    validateSession(session);

    setState((previous) => ({
      ...previous,

      data: {
        ...previous.data,
        vin: result.data,
      },

      timestamps: {
        ...previous.timestamps,
        vin: Date.now(),
      },
    }));

    appendErrors(result.errors);

    return !hasTransportError(result.errors);
  }

  async function fetchSensors(
    service: ObdDiagnosticsService,
    session: number,
    keys?: ObdPidKey[],
  ): Promise<DiagnosticBatchResult<ObdPidReading>> {
    validateSession(session);

    const result = await service.readAllPids(keys);

    validateSession(session);

    setState((previous) => ({
      ...previous,

      data: {
        ...previous.data,

        readings: keys
          ? [
              ...previous.data.readings.filter(
                (reading) => !keys.includes(reading.key),
              ),
              ...result.data,
            ]
          : result.data,
      },

      timestamps: {
        ...previous.timestamps,
        sensors: Date.now(),
      },
    }));

    appendErrors(result.errors);

    return result;
  }

  async function fetchFaults(
    service: ObdDiagnosticsService,
    session: number,
  ): Promise<boolean> {
    validateSession(session);

    const result = await service.readAllDtcs();

    validateSession(session);

    setState((previous) => ({
      ...previous,

      data: {
        ...previous.data,
        dtcs: result.data,
      },

      timestamps: {
        ...previous.timestamps,
        faults: Date.now(),
      },
    }));

    appendErrors(result.errors);

    return !hasTransportError(result.errors);
  }

  async function fetchSupportedPids(
    service: ObdDiagnosticsService,
    session: number,
  ): Promise<boolean> {
    validateSession(session);

    const result = await service.discoverSupportedPids();

    validateSession(session);

    setState((previous) => ({
      ...previous,

      data: {
        ...previous.data,
        supportedPids: result.data,
      },

      timestamps: {
        ...previous.timestamps,
        supportedPids: Date.now(),
      },
    }));

    appendErrors(result.errors);

    return !hasTransportError(result.errors);
  }

  function hasTransportError(errors: DiagnosticError[]): boolean {
    return errors.some((error) => error.stage === "transport");
  }

  async function readVin(): Promise<void> {
    await execute("vin", async (service, session) => {
      await fetchVin(service, session);
    });
  }

  async function readSensors(keys?: ObdPidKey[]): Promise<void> {
    await readSensorsResult(keys);
  }

  async function readLiveSensors(
    keys: ObdPidKey[],
  ): Promise<DiagnosticBatchResult<ObdPidReading> | null> {
    return execute("live-sensors", async (service, session) => {
      validateSession(session);

      const result = await service.readAllPids(keys);

      validateSession(session);

      return result;
    });
  }

  async function readSensorsResult(
    keys?: ObdPidKey[],
  ): Promise<DiagnosticBatchResult<ObdPidReading> | null> {
    return execute("sensors", (service, session) =>
      fetchSensors(service, session, keys),
    );
  }

  async function scanFaults(): Promise<void> {
    await execute("faults", async (service, session) => {
      await fetchFaults(service, session);
    });
  }

  async function discoverSupportedPids(): Promise<void> {
    await execute("supported-pids", async (service, session) => {
      await fetchSupportedPids(service, session);
    });
  }

  async function runFullScan(): Promise<void> {
    await execute("full-scan", async (service, session) => {
      const vinCompleted = await fetchVin(service, session);

      if (!vinCompleted) {
        return;
      }

      const discoveryCompleted = await fetchSupportedPids(service, session);

      if (!discoveryCompleted) {
        return;
      }

      const sensorsResult = await fetchSensors(service, session);

      if (hasTransportError(sensorsResult.errors)) {
        return;
      }

      await fetchFaults(service, session);
    });
  }

  function clearErrors(): void {
    setState((previous) => ({
      ...previous,
      errors: [],
    }));
  }

  function clearDiagnostics(): void {
    if (operationLock.current) {
      return;
    }

    setState(createInitialState());
  }

  const faultCount = state.data.dtcs.reduce(
    (total, module) => total + module.count,
    0,
  );

  const ecuIds = [
    ...new Set([
      ...state.data.vin.map((reading) => reading.ecuId),

      ...state.data.readings.map((reading) => reading.ecuId),

      ...state.data.dtcs.map((reading) => reading.ecuId),

      ...state.data.supportedPids.map((reading) => reading.ecuId),
    ]),
  ].sort();

  return {
    mode,

    canDiagnose,
    isLoading,

    activeOperation: state.activeOperation,

    vin: state.data.vin,
    readings: state.data.readings,
    dtcs: state.data.dtcs,
    supportedPids: state.data.supportedPids,

    timestamps: state.timestamps,
    errors: state.errors,

    faultCount,
    ecuIds,

    readVin,
    readSensors,
    readSensorsResult,
    readLiveSensors,
    scanFaults,
    discoverSupportedPids,
    runFullScan,

    clearErrors,
    clearDiagnostics,
  };
}
