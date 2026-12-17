import { useEffect, useRef, useState } from "react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";
import { ObdDiagnosticsService } from "../services/ObdDiagnosticsService";

import type {
  LiveSensorHistory,
  LiveSensorInterval,
  LiveSensorsConfig,
} from "../types/live-sensors.types";
import type { ObdPidKey } from "../types/pid.types";

const MAX_SAMPLES = 120;

const DEFAULT_CONFIG: LiveSensorsConfig = {
  intervalMs: 2000,
  keys: ["engineRpm", "vehicleSpeed", "controlModuleVoltage"],
};

interface UseLiveSensorsOptions {
  canDiagnose: boolean;
  isLoading: boolean;
}

export function useLiveSensors({
  canDiagnose,
  isLoading,
}: UseLiveSensorsOptions) {
  const { runExclusiveOperation, isOperationBusy } = useObdConnection();
  const [isRunning, setIsRunning] = useState(false);
  const [config, setConfig] = useState<LiveSensorsConfig>(DEFAULT_CONFIG);
  const [history, setHistory] = useState<LiveSensorHistory>({});
  const [cycleCount, setCycleCount] = useState(0);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const running = useRef(false);
  const generation = useRef(0);
  const wake = useRef<(() => void) | null>(null);
  const stopping = useRef(false);

  function cancel(): void {
    generation.current += 1;
    stopping.current = true;
    wake.current?.();
  }

  useEffect(() => {
    if (!canDiagnose) {
      generation.current += 1;
      stopping.current = true;
      wake.current?.();
      setHistory({});
      setCycleCount(0);
      setLastUpdate(null);
      setError(null);
    }
    return () => {
      generation.current += 1;
      stopping.current = true;
      wake.current?.();
    };
  }, [canDiagnose]);

  function start(): void {
    if (
      !canDiagnose ||
      isLoading ||
      isOperationBusy ||
      running.current ||
      config.keys.length === 0
    )
      return;
    running.current = true;
    stopping.current = false;
    const currentGeneration = ++generation.current;
    const isCurrent = () => generation.current === currentGeneration;
    const keys = [...config.keys];
    const interval = config.intervalMs;
    setError(null);
    setIsRunning(true);

    function wait(): Promise<void> {
      return new Promise((resolve) => {
        const finish = () => {
          clearTimeout(timer);
          wake.current = null;
          resolve();
        };
        const timer = setTimeout(finish, interval);
        wake.current = finish;
        if (!isCurrent()) finish();
      });
    }

    void (async () => {
      try {
        await runExclusiveOperation("live-monitoring", async (send) => {
          const service = new ObdDiagnosticsService(async (command) => {
            if (!isCurrent()) throw new Error("Monitoramento interrompido.");
            return send(command);
          });
          while (isCurrent()) {
            const result = await service.readAllPids(keys);
            if (!isCurrent()) break;
            const timestamp = Date.now();

            setHistory((previous) => {
              const next = { ...previous };

              for (const reading of result.data) {
                const id = `${reading.ecuId}-${reading.key}`;

                const existing = next[id];

                next[id] = {
                  ecuId: reading.ecuId,
                  key: reading.key,
                  name: reading.name,
                  unit: reading.unit,

                  samples: [
                    ...(existing?.samples ?? []),

                    {
                      timestamp,
                      value: reading.value,
                    },
                  ].slice(-MAX_SAMPLES),
                };
              }

              return next;
            });

            setCycleCount((previous) => previous + 1);

            if (result.data.length > 0) {
              setLastUpdate(timestamp);
            }

            const transportError = result.errors.find(
              (item) => item.stage === "transport",
            );
            if (transportError) throw new Error(transportError.message);
            setError(
              result.data.length === 0
                ? "Nenhuma leitura válida recebida."
                : result.errors.length > 0
                  ? "Consulta concluída com respostas parciais."
                  : null,
            );
            await wait();
          }
        });
      } catch (error) {
        if (isCurrent())
          setError(
            error instanceof Error ? error.message : "Falha no monitoramento.",
          );
      } finally {
        running.current = false;
        stopping.current = false;
        setIsRunning(false);
      }
    })();
  }

  function stop(): void {
    if (running.current && !stopping.current) cancel();
  }

  function changeInterval(intervalMs: LiveSensorInterval): void {
    if (running.current) {
      return;
    }

    setConfig((previous) => ({
      ...previous,
      intervalMs,
    }));
  }

  function toggleSensor(key: ObdPidKey): void {
    if (running.current) {
      return;
    }

    setConfig((previous) => ({
      ...previous,

      keys: previous.keys.includes(key)
        ? previous.keys.filter((item) => item !== key)
        : [...previous.keys, key],
    }));
  }

  function clearHistory(): void {
    if (running.current) {
      return;
    }

    setHistory({});
    setCycleCount(0);
    setLastUpdate(null);
    setError(null);
  }

  return {
    isRunning,
    config,
    history,
    cycleCount,
    lastUpdate,
    error,

    start,
    stop,
    changeInterval,
    toggleSensor,
    clearHistory,
  };
}
