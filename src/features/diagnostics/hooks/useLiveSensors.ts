import { useEffect, useRef, useState } from "react";

import type {
  LiveSensorHistory,
  LiveSensorInterval,
  LiveSensorsConfig,
} from "../types/live-sensors.types";
import type { ObdPidKey, ObdPidReading } from "../types/pid.types";
import type { DiagnosticBatchResult } from "../types/diagnostics.types";

const MAX_SAMPLES = 120;

const DEFAULT_CONFIG: LiveSensorsConfig = {
  intervalMs: 2000,

  keys: ["engineRpm", "vehicleSpeed", "controlModuleVoltage"],
};

interface UseLiveSensorsOptions {
  canDiagnose: boolean;
  isLoading: boolean;

  readSensors: (
    keys: ObdPidKey[],
  ) => Promise<DiagnosticBatchResult<ObdPidReading> | null>;
}

export function useLiveSensors({
  canDiagnose,
  isLoading,
  readSensors,
}: UseLiveSensorsOptions) {
  const [isRunning, setIsRunning] = useState(false);
  const [config, setConfig] = useState<LiveSensorsConfig>(DEFAULT_CONFIG);
  const [history, setHistory] = useState<LiveSensorHistory>({});
  const [cycleCount, setCycleCount] = useState(0);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const latestOptions = useRef({
    canDiagnose,
    isLoading,
    readSensors,
  });

  const generation = useRef(0);

  const inFlight = useRef(false);

  useEffect(() => {
    latestOptions.current = {
      canDiagnose,
      isLoading,
      readSensors,
    };
  }, [canDiagnose, isLoading, readSensors]);

  useEffect(() => {
    if (!canDiagnose) {
      generation.current += 1;

      setIsRunning(false);
      setHistory({});
      setCycleCount(0);
      setLastUpdate(null);
      setError(null);
    }
  }, [canDiagnose]);

  useEffect(() => {
    if (!isRunning || !canDiagnose) {
      return;
    }

    const currentGeneration = ++generation.current;

    let timeout: ReturnType<typeof setTimeout> | null = null;

    function isCurrent(): boolean {
      return generation.current === currentGeneration;
    }

    function schedule(delay: number): void {
      if (!isCurrent()) {
        return;
      }

      timeout = setTimeout(() => {
        void tick();
      }, delay);
    }

    async function tick(): Promise<void> {
      if (!isCurrent()) {
        return;
      }

      const options = latestOptions.current;

      if (!options.canDiagnose) {
        setIsRunning(false);

        return;
      }

      if (options.isLoading || inFlight.current) {
        schedule(250);

        return;
      }

      inFlight.current = true;

      try {
        const result = await options.readSensors(config.keys);

        if (!isCurrent()) {
          return;
        }

        if (result === null) {
          schedule(250);

          return;
        }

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

        if (transportError) {
          setError(transportError.message);

          setIsRunning(false);

          return;
        }

        if (result.data.length === 0) {
          setError("Nenhuma leitura válida recebida.");
        } else if (result.errors.length > 0) {
          setError("Consulta concluída com respostas parciais.");
        } else {
          setError(null);
        }

        schedule(config.intervalMs);
      } catch (error) {
        if (!isCurrent()) {
          return;
        }

        setError(
          error instanceof Error ? error.message : "Falha no monitoramento.",
        );

        setIsRunning(false);
      } finally {
        inFlight.current = false;
      }
    }

    schedule(0);

    return () => {
      generation.current += 1;

      if (timeout !== null) {
        clearTimeout(timeout);
      }
    };
  }, [isRunning, canDiagnose, config]);

  function start(): void {
    if (!canDiagnose || isLoading || config.keys.length === 0) {
      return;
    }

    setError(null);
    setIsRunning(true);
  }

  function stop(): void {
    generation.current += 1;

    setIsRunning(false);
  }

  function changeInterval(intervalMs: LiveSensorInterval): void {
    if (isRunning) {
      return;
    }

    setConfig((previous) => ({
      ...previous,
      intervalMs,
    }));
  }

  function toggleSensor(key: ObdPidKey): void {
    if (isRunning) {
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
    if (isRunning || inFlight.current) {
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
