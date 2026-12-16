import { Activity, AlertTriangle, Cpu, ListChecks } from "lucide-react";

interface DashboardSummaryProps {
  ecuCount: number;
  readingCount: number;
  faultCount: number;
  rangeCount: number;
  faultsConsulted: boolean;
}

export function DashboardSummary({
  ecuCount,
  readingCount,
  faultCount,
  rangeCount,
  faultsConsulted,
}: DashboardSummaryProps) {
  const items = [
    {
      label: "ECUs identificadas",
      value: ecuCount,
      icon: Cpu,
      variant: "blue",
    },
    {
      label: "Códigos retornados",
      value: faultsConsulted ? faultCount : "—",
      icon: AlertTriangle,
      variant: faultsConsulted && faultCount > 0 ? "amber" : "blue",
    },
    {
      label: "Leituras disponíveis",
      value: readingCount,
      icon: Activity,
      variant: "green",
    },
    {
      label: "Intervalos de PIDs",
      value: rangeCount,
      icon: ListChecks,
      variant: "purple",
    },
  ];

  return (
    <div className="dashboard-summary-grid">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <article key={item.label} className="dashboard-summary-card">
            <div className={`dashboard-summary-icon ${item.variant}`}>
              <Icon size={22} />
            </div>

            <strong>{item.value}</strong>

            <span>{item.label}</span>
          </article>
        );
      })}
    </div>
  );
}
