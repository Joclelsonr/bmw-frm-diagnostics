import {
  Cable,
  Bluetooth,
  RefreshCw,
  FlaskConical,
  LoaderCircle,
} from "lucide-react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { formatVoltage } from "../utils/dashboard.utils";

export function ConnectionCard() {
  const {
    mode,
    status,
    device,
    error,

    elm327Info,
    vehicleInfo,

    isConnected,
    isConnecting,
    isInitializing,
    isVehicleConnected,

    changeMode,
    connect,
    disconnect,
    checkVehicleConnection,
  } = useObdConnection();

  const isBusy = isConnecting || isInitializing;

  const canChangeMode = status === "disconnected";

  return (
    <section className="dashboard-card">
      <div className="dashboard-card-header">
        <Bluetooth size={20} />

        <h2>Conexão com o veículo</h2>
      </div>

      <div className="dashboard-connection-modes">
        <button
          type="button"
          className={`dashboard-mode-button ${mode === "mock" ? "active" : ""}`}
          disabled={!canChangeMode}
          onClick={() => changeMode("mock")}
        >
          <FlaskConical size={18} />
          Simulador
        </button>

        <button
          type="button"
          className={`dashboard-mode-button ${
            mode === "bluetooth" ? "active" : ""
          }`}
          disabled={!canChangeMode}
          onClick={() => changeMode("bluetooth")}
        >
          <Bluetooth size={18} />
          Bluetooth
        </button>
      </div>

      {isConnected && device && (
        <div className="dashboard-device">
          <div className="dashboard-device-icon">
            <Cable size={24} />
          </div>

          <div>
            <strong>{device.name}</strong>

            <p>{elm327Info?.version ?? "Adaptador OBD-II"}</p>
          </div>
        </div>
      )}

      <div className="dashboard-connection-details">
        <div>
          <span>Protocolo</span>

          <strong>{vehicleInfo?.protocol ?? "—"}</strong>
        </div>

        <div>
          <span>Tensão na inicialização</span>

          <strong>{formatVoltage(elm327Info?.voltage)}</strong>
        </div>

        <div>
          <span>Comunicação com o veículo</span>

          <strong
            className={isVehicleConnected ? "dashboard-text-success" : ""}
          >
            {isVehicleConnected ? "Estabelecida" : "Não estabelecida"}
          </strong>
        </div>
      </div>

      {error && <p className="dashboard-error">{error}</p>}

      <div className="dashboard-actions">
        {isConnected ? (
          <>
            <button
              type="button"
              className="dashboard-button danger"
              onClick={() => void disconnect()}
            >
              Desconectar
            </button>

            {!isVehicleConnected && (
              <button
                type="button"
                className="dashboard-button secondary"
                onClick={() => void checkVehicleConnection()}
              >
                <RefreshCw size={16} />
                Testar comunicação
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            className="dashboard-button primary"
            disabled={isBusy}
            onClick={() => void connect()}
          >
            {isBusy ? (
              <LoaderCircle size={18} className="dashboard-spin" />
            ) : (
              <Bluetooth size={18} />
            )}

            {isConnecting
              ? "Conectando..."
              : isInitializing
                ? "Inicializando..."
                : "Conectar adaptador"}
          </button>
        )}
      </div>
    </section>
  );
}
