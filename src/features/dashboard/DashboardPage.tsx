import { useObdController } from "../connection/hooks/useObdController";

import {
  Unplug,
  CarFront,
  Activity,
  Bluetooth,
  LoaderCircle,
} from "lucide-react";

import { metrics } from "../../constants/metrics";

import type { ObdConnectionStatus } from "../connection/types/obd.types";

export function DashboardPage() {
  const {
    status,
    device,
    error,
    isConnected,
    isConnecting,
    connect,
    disconnect,
  } = useObdController();

  const connectionStatus: Record<ObdConnectionStatus, string> = {
    disconnected: "Desconectado",
    connecting: "Conectando...",
    initializing: "Inicializando...",
    connected: "Conectado",
    error: "Erro na conexão",
  };

  return (
    <main className="dashboard">
      <section className="welcome-section">
        <div>
          <span className="eyebrow">PAINEL DE CONTROLE</span>
          <h1>Diagnóstico do veículo</h1>
          <p>
            Monitore a conexão, a bateria e os módulos eletrônicos da sua BMW.
          </p>
        </div>

        <div className="vehicle-badge">
          <CarFront size={18} />
          BMW X1 E84
        </div>
      </section>

      <section className="metrics-grid">
        {metrics.map(({ label, value, description, icon: Icon, status }) => (
          <article className="metric-card" key={label}>
            <div className="metric-top">
              <span>{label}</span>

              <div className="metric-icon">
                <Icon size={20} />
              </div>
            </div>

            <strong className={status === "offline" ? "offline-text" : ""}>
              {value}
            </strong>

            <span className="metric-description">{description}</span>
          </article>
        ))}
      </section>

      <section className="content-grid">
        <article className="panel vehicle-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">VEÍCULO</span>
              <h3>Informações gerais</h3>
            </div>

            <CarFront size={21} />
          </div>

          <div className="vehicle-info">
            <div className="vehicle-illustration">
              <CarFront size={76} strokeWidth={1} />
            </div>

            <div className="vehicle-details">
              <h2>BMW X1</h2>
              <p>Geração E84</p>

              <div className="detail-row">
                <span>Ano / Modelo</span>
                <strong>2010 / 2011</strong>
              </div>

              <div className="detail-row">
                <span>Módulo FRM</span>
                <strong>FRM3 — não identificado</strong>
              </div>

              <div className="detail-row">
                <span>Status do veículo</span>
                <strong className={isConnected ? "" : "offline-text"}>
                  {isConnected ? "Conectado" : "Sem conexão"}
                </strong>
              </div>
            </div>
          </div>
        </article>

        <article className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">SISTEMA</span>
              <h3>Atividade recente</h3>
            </div>

            <Activity size={21} />
          </div>

          <div className="empty-state">
            <div className="empty-icon">
              <Activity size={25} />
            </div>

            <strong>Nenhuma atividade</strong>

            <p>
              As leituras e os diagnósticos realizados serão apresentados aqui.
            </p>
          </div>
        </article>
      </section>

      <section className="panel connection-panel">
        <div className="connection-copy">
          <div className="connection-icon">
            <Bluetooth size={23} />
          </div>

          <div>
            <h3>{isConnected ? device?.name : "Conecte seu adaptador OBD"}</h3>

            <p>
              {isConnected
                ? `Adaptador conectado utilizando ${device?.protocol}.`
                : "Conecte um adaptador compatível para iniciar a comunicação com o veículo."}
            </p>

            {device?.isMock && (
              <small>
                Modo de simulação — nenhuma leitura real do veículo.
              </small>
            )}

            {error && <p className="offline-text">{error}</p>}
          </div>
        </div>

        <div className="connection-actions">
          <span className="connection-tag">{connectionStatus[status]}</span>

          {isConnected ? (
            <button
              type="button"
              className="connection-button"
              onClick={disconnect}
            >
              <Unplug size={17} />
              Desconectar
            </button>
          ) : (
            <button
              type="button"
              className="connection-button"
              onClick={connect}
              disabled={isConnecting}
            >
              {isConnecting ? (
                <LoaderCircle size={17} className="spin" />
              ) : (
                <Bluetooth size={17} />
              )}

              {isConnecting ? "Conectando..." : "Conectar OBD"}
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
