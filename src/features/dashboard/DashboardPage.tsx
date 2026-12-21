import "./dashboard.css";

import { useState } from "react";

import { useLiveSensors } from "../diagnostics/hooks/useLiveSensors";
import { useVehicleDiagnostics } from "../diagnostics/hooks/useVehicleDiagnostics";
import { useAdapterCapabilities } from "../connection/hooks/useAdapterCapabilities";

import { EcuList } from "./components/EcuList";
import { FaultList } from "./components/FaultList";
import { SensorsGrid } from "./components/SensorsGrid";
import { ConnectionCard } from "./components/ConnectionCard";
import { VehicleInfoCard } from "./components/VehicleInfoCard";
import { DashboardLayout } from "./components/DashboardLayout";
import { DashboardSummary } from "./components/DashboardSummary";
import { DiagnosticErrors } from "./components/DiagnosticErrors";
import { LiveSensorsPanel } from "./components/LiveSensorsPanel";
import { DiagnosticActions } from "./components/DiagnosticActions";
import { useObdConnection } from "../connection/hooks/useObdConnection";
import { Elm327Terminal } from "../diagnostics/components/Elm327Terminal";
import { AdapterCapabilitiesPanel } from "../connection/components/AdapterCapabilitiesPanel";
import { Elm327TemporaryConfigurationTest } from "../connection/components/Elm327TemporaryConfigurationTest";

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
    scanFaults,
    discoverSupportedPids,
    runFullScan,

    clearErrors,
    clearDiagnostics,
  } = useVehicleDiagnostics();

  const { isOperationBusy } = useObdConnection();

  const monitoring = useLiveSensors({
    canDiagnose,
    isLoading: isLoading || isOperationBusy,
  });

  const capabilities = useAdapterCapabilities({
    isExternalBusy: isLoading || monitoring.isRunning || isOperationBusy,
  });

  const isDiagnosticBusy =
    isLoading ||
    monitoring.isRunning ||
    capabilities.isRunning ||
    isOperationBusy;

  const canExecuteDiagnostics =
    canDiagnose &&
    !capabilities.isRunning &&
    !isOperationBusy &&
    !monitoring.isRunning;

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
          canDiagnose={canExecuteDiagnostics}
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

        <Elm327TemporaryConfigurationTest />
      </div>

      <div className="dashboard-view" hidden={activeView !== "sensors"}>
        <SensorsGrid
          readings={readings}
          timestamp={timestamps.sensors}
          canDiagnose={canExecuteDiagnostics}
          isLoading={isDiagnosticBusy}
          onRefresh={readSensors}
        />
      </div>

      <div className="dashboard-view" hidden={activeView !== "monitoring"}>
        <LiveSensorsPanel
          monitoring={monitoring}
          canDiagnose={canDiagnose}
          isLoading={
            isLoading ||
            (!monitoring.isRunning &&
              (isOperationBusy || capabilities.isRunning))
          }
        />
      </div>

      <div className="dashboard-view" hidden={activeView !== "faults"}>
        <FaultList
          modules={dtcs}
          timestamp={timestamps.faults}
          canDiagnose={canExecuteDiagnostics}
          isLoading={isDiagnosticBusy}
          onRefresh={scanFaults}
        />
      </div>

      <div className="dashboard-view" hidden={activeView !== "modules"}>
        <EcuList
          ecuIds={ecuIds}
          supportedPids={supportedPids}
          timestamp={timestamps.supportedPids}
          canDiagnose={canExecuteDiagnostics}
          isLoading={isDiagnosticBusy}
          onRefresh={discoverSupportedPids}
        />
      </div>

      <div className="dashboard-view" hidden={activeView !== "adapter"}>
        <AdapterCapabilitiesPanel capabilities={capabilities} />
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
