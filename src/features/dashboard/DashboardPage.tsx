import "./dashboard.css";

import { useState } from "react";

import { useVehicleDiagnostics } from "../diagnostics/hooks/useVehicleDiagnostics";
import { useLiveSensors } from "../diagnostics/hooks/useLiveSensors";

import { DashboardLayout } from "./components/DashboardLayout";
import { ConnectionCard } from "./components/ConnectionCard";
import { VehicleInfoCard } from "./components/VehicleInfoCard";
import { DashboardSummary } from "./components/DashboardSummary";
import { DiagnosticActions } from "./components/DiagnosticActions";
import { DiagnosticErrors } from "./components/DiagnosticErrors";
import { SensorsGrid } from "./components/SensorsGrid";
import { FaultList } from "./components/FaultList";
import { EcuList } from "./components/EcuList";
import { LiveSensorsPanel } from "./components/LiveSensorsPanel";
import { Elm327Terminal } from "../diagnostics/components/Elm327Terminal";

import type { DashboardView } from "./types/navigation.types";

export function DashboardPage() {
  const [activeView, setActiveView] = useState<DashboardView>("overview");

  const {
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

  function navigate(view: DashboardView): void {
    setActiveView(view);
  }

  return (
    <DashboardLayout
      activeView={activeView}
      onNavigate={navigate}
      isMonitoring={monitoring.isRunning}
    >
      <div className="dashboard-view" hidden={activeView !== "overview"}>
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
      </div>

      <div className="dashboard-view" hidden={activeView !== "sensors"}>
        <SensorsGrid
          readings={readings}
          timestamp={timestamps.sensors}
          canDiagnose={canDiagnose}
          isLoading={isDiagnosticBusy}
          onRefresh={readSensors}
        />
      </div>

      <div className="dashboard-view" hidden={activeView !== "monitoring"}>
        <LiveSensorsPanel
          monitoring={monitoring}
          canDiagnose={canDiagnose}
          isLoading={isLoading}
        />
      </div>

      <div className="dashboard-view" hidden={activeView !== "faults"}>
        <FaultList
          modules={dtcs}
          timestamp={timestamps.faults}
          canDiagnose={canDiagnose}
          isLoading={isDiagnosticBusy}
          onRefresh={scanFaults}
        />
      </div>

      <div className="dashboard-view" hidden={activeView !== "modules"}>
        <EcuList
          ecuIds={ecuIds}
          supportedPids={supportedPids}
          timestamp={timestamps.supportedPids}
          canDiagnose={canDiagnose}
          isLoading={isDiagnosticBusy}
          onRefresh={discoverSupportedPids}
        />
      </div>

      <div className="dashboard-view" hidden={activeView !== "terminal"}>
        <Elm327Terminal isDiagnosticBusy={isDiagnosticBusy} />
      </div>

      {activeView !== "terminal" && (
        <DiagnosticErrors errors={errors} onClear={clearErrors} />
      )}
    </DashboardLayout>
  );
}
