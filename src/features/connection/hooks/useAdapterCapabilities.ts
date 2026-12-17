import { useEffect, useRef, useState } from "react";

import { useObdConnection } from "./useObdConnection";

import { AdapterCapabilitiesService } from "../services/AdapterCapabilitiesService";

import type { AdapterCapabilitiesReport } from "../types/adapter-capabilities.types";

interface UseAdapterCapabilitiesOptions {
  isExternalBusy?: boolean;
}

export function useAdapterCapabilities({
  isExternalBusy = false,
}: UseAdapterCapabilitiesOptions = {}) {
  const { mode, isConnected, isOperationBusy, runExclusiveOperation } = useObdConnection();
  const [report, setReport] = useState<AdapterCapabilitiesReport | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const operationLock = useRef(false);
  const sessionId = useRef(0);

  const canInvestigate = isConnected && !isExternalBusy && !isOperationBusy && !isRunning;

  useEffect(() => {
    sessionId.current += 1;

    operationLock.current = false;

    setReport(null);
    setError(null);
    setIsRunning(false);

    return () => {
      sessionId.current += 1;
    };
  }, [mode, isConnected]);

  function isCurrentSession(session: number): boolean {
    return session === sessionId.current;
  }

  async function investigate(): Promise<void> {
    if (!canInvestigate || operationLock.current) {
      return;
    }

    operationLock.current = true;

    const session = sessionId.current;

    setIsRunning(true);
    setError(null);
    setReport(null);

    try {
      const result = await runExclusiveOperation(
        "adapter-capabilities",
        async (send) => {
          const service = new AdapterCapabilitiesService(async (command) => {
            if (!isCurrentSession(session)) {
              throw new Error("Sessão de investigação interrompida.");
            }
            const response = await send(command);
            if (!isCurrentSession(session)) {
              throw new Error("Sessão de investigação interrompida.");
            }
            return response;
          });
          return service.checkAll();
        },
      );

      if (!isCurrentSession(session)) {
        return;
      }

      setReport(result);
    } catch (error) {
      if (!isCurrentSession(session)) {
        return;
      }

      setError(
        error instanceof Error
          ? error.message
          : "Falha ao investigar o adaptador.",
      );
    } finally {
      if (isCurrentSession(session)) {
        operationLock.current = false;
        setIsRunning(false);
      }
    }
  }

  function clearReport(): void {
    if (operationLock.current) {
      return;
    }

    setReport(null);
    setError(null);
  }

  const results = report?.results ?? [];

  const supportedCount = results.filter(
    (result) => result.status === "supported",
  ).length;

  const unsupportedCount = results.filter(
    (result) => result.status === "unsupported",
  ).length;

  const unknownCount = results.filter(
    (result) => result.status === "unknown",
  ).length;

  const errorCount = results.filter(
    (result) => result.status === "error",
  ).length;

  return {
    mode,
    report,
    results,
    error,

    isRunning,
    canInvestigate,

    supportedCount,
    unsupportedCount,
    unknownCount,
    errorCount,

    investigate,
    clearReport,
  };
}
