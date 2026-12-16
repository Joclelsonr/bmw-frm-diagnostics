import "./dashboard.css";

import { FlaskConical } from "lucide-react";

import { useLiveSensors } from "../diagnostics/hooks/useLiveSensors";
import { useObdConnection } from "../connection/hooks/useObdConnection";
import { useVehicleDiagnostics } from "../diagnostics/hooks/useVehicleDiagnostics";

import { ConnectionCard } from "./components/ConnectionCard";
import { DashboardHeader } from "./components/DashboardHeader";
import { VehicleInfoCard } from "./components/VehicleInfoCard";
import { DashboardSummary } from "./components/DashboardSummary";
import { DiagnosticErrors } from "./components/DiagnosticErrors";
import { LiveSensorsPanel } from "./components/LiveSensorsPanel";
import { DiagnosticActions } from "./components/DiagnosticActions";

import { SensorsGrid } from "./components/SensorsGrid";
import { FaultList } from "./components/FaultList";
import { EcuList } from "./components/EcuList";

export function DashboardPage() {
  const { status } = useObdConnection();

  const {
    mode,

    canDiagnose,
    isLoading,
    activeOperation,

    vin,
    readings,
    dtcs,
    supportedPids,

    timestamps,
    errors,

    ecuIds,
    faultCount,

    readVin,
    readSensors,
    // readSensorsResult,
    readLiveSensors,
    scanFaults,
    discoverSupportedPids,
    runFullScan,

    clearErrors,
    clearDiagnostics,
  } = useVehicleDiagnostics();

  const monitoring = useLiveSensors({
    canDiagnose,
    isLoading,
    readSensors: readLiveSensors,
  });

  const isDiagnosticBusy = isLoading || monitoring.isRunning;

  return (
    <main className="dashboard">
      <DashboardHeader status={status} />

      <div className="dashboard-content">
        <div className="dashboard-page-heading">
          <h2>Visão geral</h2>

          <p>Monitoramento e diagnóstico do veículo</p>
        </div>

        {mode === "mock" && (
          <div className="dashboard-mock-notice">
            <FlaskConical size={18} />
            Modo simulador — dados de demonstração.
          </div>
        )}

        <div className="dashboard-overview-grid">
          <ConnectionCard />

          <VehicleInfoCard vin={vin} timestamp={timestamps.vin} />
        </div>

        <DashboardSummary
          ecuCount={ecuIds.length}
          readingCount={readings.length}
          faultCount={faultCount}
          rangeCount={supportedPids.length}
          faultsConsulted={dtcs.length > 0}
        />

        <DiagnosticActions
          canDiagnose={canDiagnose}
          isLoading={isLoading}
          isMonitoring={monitoring.isRunning}
          activeOperation={activeOperation}
          onFullScan={runFullScan}
          onReadVin={readVin}
          onReadSensors={readSensors}
          onScanFaults={scanFaults}
          onDiscoverPids={discoverSupportedPids}
          onClear={clearDiagnostics}
        />

        <SensorsGrid
          readings={readings}
          timestamp={timestamps.sensors}
          canDiagnose={canDiagnose}
          isLoading={isDiagnosticBusy}
          onRefresh={readSensors}
        />

        <LiveSensorsPanel
          monitoring={monitoring}
          canDiagnose={canDiagnose}
          isLoading={isLoading}
        />

        <div className="dashboard-details-grid">
          <FaultList
            modules={dtcs}
            timestamp={timestamps.faults}
            canDiagnose={canDiagnose}
            isLoading={isDiagnosticBusy}
            onRefresh={scanFaults}
          />

          <EcuList
            ecuIds={ecuIds}
            supportedPids={supportedPids}
            timestamp={timestamps.supportedPids}
            canDiagnose={canDiagnose}
            isLoading={isDiagnosticBusy}
            onRefresh={discoverSupportedPids}
          />
        </div>

        <DiagnosticErrors errors={errors} onClear={clearErrors} />
      </div>
    </main>
  );
}
