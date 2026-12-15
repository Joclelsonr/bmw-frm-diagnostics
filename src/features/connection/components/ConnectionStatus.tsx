import { useObdConnection } from "../hooks/useObdConnection";

export function ConnectionStatus() {
  const { device, status, isConnected } = useObdConnection();

  return (
    <div
      style={{
        padding: 16,
        background: "#111827",
        color: "#ffffff",
        borderBottom: "1px solid #334155",
      }}
    >
      <p>Status: {status}</p>

      <p>Dispositivo: {device?.name ?? "Nenhum"}</p>

      <p>Conectado: {isConnected ? "Sim" : "Não"}</p>
    </div>
  );
}
