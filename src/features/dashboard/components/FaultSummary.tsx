import type {
  DtcStatus,
  DtcModuleReading,
} from "../../diagnostics/types/dtc.types";

interface FaultSummaryProps {
  modules: DtcModuleReading[];
}

const FAULT_STATUSES: {
  status: DtcStatus;
  label: string;
}[] = [
  {
    status: "stored",
    label: "Armazenados",
  },
  {
    status: "pending",
    label: "Pendentes",
  },
  {
    status: "permanent",
    label: "Permanentes",
  },
];

export function FaultSummary({ modules }: FaultSummaryProps) {
  return (
    <div className="dashboard-fault-summary">
      {FAULT_STATUSES.map((item) => {
        const responses = modules.filter(
          (module) => module.status === item.status,
        );

        const count = responses.reduce(
          (total, module) => total + module.count,
          0,
        );

        const hasResponse = responses.length > 0;

        return (
          <article key={item.status} className="dashboard-fault-stat">
            <strong className={count > 0 ? "dashboard-text-warning" : ""}>
              {hasResponse ? count : "—"}
            </strong>

            <span>{item.label}</span>

            <small>
              {hasResponse
                ? `${responses.length} respostas`
                : "Sem resposta válida"}
            </small>
          </article>
        );
      })}
    </div>
  );
}
