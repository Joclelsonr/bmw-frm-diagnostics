import {
  Cpu,
  CarFront,
  Bluetooth,
  BatteryMedium,
  LoaderCircle,
} from "lucide-react";

import { useObdConnection } from "../hooks/useObdConnection";

export function ObdConnectionInfo() {
  const {
    device,
    elm327Info,
    vehicleInfo,
    isConnected,
    isInitializing,
    isVehicleConnected,
    checkVehicleConnection,
  } = useObdConnection();

  if (isInitializing) {
    return (
      <div className="obd-initializing">
        <LoaderCircle size={20} />

        <span>Inicializando adaptador ELM327...</span>
      </div>
    );
  }

  if (!isConnected || !device) {
    return null;
  }

  return (
    <section className="obd-connection-info">
      <header className="obd-info-header">
        <Bluetooth size={20} />

        <h3>Informações da conexão</h3>

        {device.isMock && <span className="obd-mock-label">Simulador</span>}
      </header>

      <div className="obd-info-grid">
        <div className="obd-info-item">
          <Cpu size={20} />

          <span>Adaptador</span>

          <strong>{elm327Info?.version ?? device.name}</strong>
        </div>

        <div className="obd-info-item">
          <BatteryMedium size={20} />

          <span>Tensão inicial</span>

          <strong>
            {elm327Info?.voltage != null
              ? `${elm327Info.voltage.toFixed(1)} V`
              : "--"}
          </strong>
        </div>

        <div className="obd-info-item">
          <Bluetooth size={20} />

          <span>Protocolo OBD</span>

          <strong>{vehicleInfo.protocol ?? "Não identificado"}</strong>
        </div>

        <div className="obd-info-item">
          <CarFront size={20} />

          <span>Comunicação com veículo</span>

          <strong
            className={
              isVehicleConnected ? "obd-text-success" : "obd-text-warning"
            }
          >
            {vehicleInfo.status === "checking"
              ? "Verificando..."
              : isVehicleConnected
                ? "Conectado"
                : "Sem comunicação"}
          </strong>
        </div>
      </div>

      {vehicleInfo.error && (
        <p className="obd-text-warning">{vehicleInfo.error}</p>
      )}

      {!isVehicleConnected && (
        <button
          type="button"
          className="elm-mode-button"
          disabled={vehicleInfo.status === "checking"}
          onClick={() => void checkVehicleConnection()}
        >
          Verificar comunicação
        </button>
      )}
    </section>
  );
}
