import { useEffect, useRef, useState } from "react";

import {
  Plug,
  Send,
  Trash2,
  Monitor,
  Terminal,
  Bluetooth,
  CircleStop,
  LoaderCircle,
} from "lucide-react";

import { useObdConnection } from "../../connection/hooks/useObdConnection";

import { TERMINAL_QUICK_COMMANDS } from "../../connection/constants/obd-command-policy";

interface TerminalEntry {
  id: number;
  command: string;
  response: string;
  timestamp: string;
  type: "success" | "error";
}

interface Elm327TerminalProps {
  isDiagnosticBusy?: boolean;
}

export function Elm327Terminal({
  isDiagnosticBusy = false,
}: Elm327TerminalProps) {
  const {
    mode,
    status,
    device,
    error,
    isConnected,
    isConnecting,
    isOperationBusy,
    activeOperation,
    connect,
    changeMode,
    disconnect,
    sendCommand,
  } = useObdConnection();

  const [command, setCommand] = useState("");
  const [entries, setEntries] = useState<TerminalEntry[]>([]);
  const [isSending, setIsSending] = useState(false);
  const sendingLock = useRef(false);
  const sessionId = useRef(0);
  const entryId = useRef(0);
  const isBusy = isDiagnosticBusy || isOperationBusy;

  useEffect(() => {
    sessionId.current += 1;
    sendingLock.current = false;
    setIsSending(false);
    return () => {
      sessionId.current += 1;
    };
  }, [mode, isConnected]);

  async function executeCommand(value: string) {
    if (isBusy || sendingLock.current) {
      return;
    }

    const normalizedCommand = value.trim();

    if (!normalizedCommand || !isConnected || isSending) return;

    sendingLock.current = true;
    const session = sessionId.current;
    const id = ++entryId.current;
    setIsSending(true);
    setCommand("");

    const timestamp = new Date().toLocaleTimeString("pt-BR");

    try {
      const response = await sendCommand(value);

      if (session !== sessionId.current) return;
      setEntries((current) => [
        {
          id,
          command: normalizedCommand.toUpperCase(),
          response,
          timestamp,
          type: "success",
        },
        ...current,
      ]);
    } catch (err) {
      if (session !== sessionId.current) return;
      setEntries((current) => [
        {
          id,
          command: normalizedCommand.toUpperCase(),
          response:
            err instanceof Error ? err.message : "Erro ao executar comando.",
          timestamp,
          type: "error",
        },
        ...current,
      ]);
    } finally {
      if (session === sessionId.current) {
        sendingLock.current = false;
        setIsSending(false);
      }
    }
  }

  async function handleSubmit(event: React.ChangeEvent<HTMLFormElement>) {
    event.preventDefault();
    await executeCommand(command);
  }

  return (
    <main className="diagnostics-page">
      <section className="welcome-section">
        <div>
          <span className="eyebrow">DIAGNÓSTICO</span>
          <h1>Terminal ELM327</h1>
          <p>
            Execute comandos de consulta autorizados e acompanhe as respostas do
            adaptador e do veículo.
          </p>
        </div>
      </section>

      <section className="panel elm-terminal-panel">
        <div className="elm-terminal-header">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">INTERFACE SERIAL</span>
              <h3>
                <Terminal size={19} />
                Console de comunicação
              </h3>
            </div>
          </div>

          <span className={`connection-tag ${status}`}>
            {status === "connected"
              ? "CONECTADO"
              : isConnecting
                ? "CONECTANDO..."
                : status === "error"
                  ? "ERRO"
                  : "DESCONECTADO"}
          </span>
        </div>

        <div className="elm-device-info">
          <Bluetooth size={18} />

          <div>
            <strong>{device?.name ?? "Nenhum adaptador conectado"}</strong>
            <span>
              {device?.protocol ?? "Aguardando conexão com o adaptador"}
            </span>
          </div>
        </div>

        <div className="elm-connection-mode">
          <span className="elm-connection-mode-label">Tipo de conexão</span>

          <div className="elm-connection-options">
            <button
              type="button"
              className={`elm-mode-button ${mode === "mock" ? "active" : ""}`}
              disabled={isConnected || isConnecting || isOperationBusy}
              aria-pressed={mode === "mock"}
              onClick={() => changeMode("mock")}
            >
              <Monitor size={18} />
              Simulador
            </button>

            <button
              type="button"
              className={`elm-mode-button ${
                mode === "bluetooth" ? "active" : ""
              }`}
              disabled={isConnected || isConnecting || isOperationBusy}
              aria-pressed={mode === "bluetooth"}
              onClick={() => changeMode("bluetooth")}
            >
              <Bluetooth size={18} />
              Bluetooth
            </button>
          </div>
        </div>

        <div className="elm-connection-actions">
          {!isConnected ? (
            <button
              type="button"
              className="connection-button"
              onClick={connect}
              disabled={isConnecting || isOperationBusy}
            >
              {isConnecting ? (
                <LoaderCircle size={17} className="spin" />
              ) : (
                <Plug size={17} />
              )}

              {isConnecting ? "Conectando..." : "Conectar adaptador"}
            </button>
          ) : (
            <button
              type="button"
              className="connection-button"
              onClick={disconnect}
            >
              <CircleStop size={17} />
              Desconectar
            </button>
          )}
        </div>

        {error && <p className="offline-text">{error}</p>}

        <div className="elm-quick-commands">
          <span className="eyebrow">COMANDOS RÁPIDOS</span>

          <div className="elm-command-list">
            {TERMINAL_QUICK_COMMANDS.map((item) => (
              <button
                key={item}
                type="button"
                className="elm-command-chip"
                disabled={!isConnected || isSending || isBusy}
                onClick={() => executeCommand(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="elm-console">
          <div className="elm-console-header">
            <span>SAÍDA DO TERMINAL</span>

            <button
              type="button"
              onClick={() => setEntries([])}
              disabled={entries.length === 0 || isSending}
              title="Limpar histórico"
            >
              <Trash2 size={16} />
              Limpar
            </button>
          </div>

          <div className="elm-console-output">
            {entries.length === 0 ? (
              <div className="elm-console-empty">
                <Terminal size={28} />
                <p>Nenhum comando executado.</p>
                <span>Conecte o adaptador para começar.</span>
              </div>
            ) : (
              entries.map((entry) => (
                <div className="elm-console-entry" key={entry.id}>
                  <div className="elm-console-command">
                    <span>{entry.timestamp}</span>
                    <strong>
                      {">"} {entry.command}
                    </strong>
                  </div>

                  <div
                    className={
                      entry.type === "success"
                        ? "elm-console-response"
                        : "elm-console-response error"
                    }
                  >
                    {entry.response}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <p className="dashboard-muted">
          Terminal em modo somente leitura. Comandos de escrita, configuração ou
          não autorizados serão bloqueados.
        </p>

        <form className="elm-command-form" onSubmit={handleSubmit}>
          <input
            type="text"
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            placeholder="Digite um comando, ex: ATI"
            disabled={!isConnected || isSending || isBusy}
            autoComplete="off"
            spellCheck={false}
          />

          <button
            type="submit"
            className="connection-button"
            disabled={!isConnected || isSending || !command.trim() || isBusy}
          >
            {isSending ? (
              <LoaderCircle size={17} className="spin" />
            ) : (
              <Send size={17} />
            )}
            Enviar
          </button>
        </form>

        {isBusy && !isSending && (
          <p className="dashboard-muted">
            Aguarde a conclusão da operação antes de enviar comandos manuais.
            {activeOperation && ` Operação ativa: ${activeOperation.type}.`}
          </p>
        )}

        <p className="elm-terminal-footer">
          {device?.isMock
            ? "SIMULAÇÃO ATIVA — respostas fictícias, sem comunicação com o veículo."
            : "Os comandos enviados serão registrados no histórico desta sessão."}
        </p>
      </section>
    </main>
  );
}
