import { FlaskConical } from "lucide-react";

import { useObdConnection } from "../connection/hooks/useObdConnection";

import { useVehicleDiagnostics } from "../diagnostics/hooks/useVehicleDiagnostics";

import { DashboardHeader } from "./components/DashboardHeader";
import { ConnectionCard } from "./components/ConnectionCard";
import { VehicleInfoCard } from "./components/VehicleInfoCard";
import { DashboardSummary } from "./components/DashboardSummary";
import { DiagnosticActions } from "./components/DiagnosticActions";
import { DiagnosticErrors } from "./components/DiagnosticErrors";

import { SensorsGrid } from "./components/SensorsGrid";
import { FaultList } from "./components/FaultList";
import { EcuList } from "./components/EcuList";

import "./dashboard.css";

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
    scanFaults,
    discoverSupportedPids,
    runFullScan,

    clearErrors,
    clearDiagnostics,
  } = useVehicleDiagnostics();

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
          isLoading={isLoading}
          onRefresh={readSensors}
        />

        <div className="dashboard-details-grid">
          <FaultList
            modules={dtcs}
            timestamp={timestamps.faults}
            canDiagnose={canDiagnose}
            isLoading={isLoading}
            onRefresh={scanFaults}
          />

          <EcuList
            ecuIds={ecuIds}
            supportedPids={supportedPids}
            timestamp={timestamps.supportedPids}
            canDiagnose={canDiagnose}
            isLoading={isLoading}
            onRefresh={discoverSupportedPids}
          />
        </div>

        <DiagnosticErrors errors={errors} onClear={clearErrors} />
      </div>
    </main>
  );
}
