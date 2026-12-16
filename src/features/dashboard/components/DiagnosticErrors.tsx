import { AlertTriangle } from "lucide-react";

import type { DiagnosticError } from "../../diagnostics/types/diagnostics.types";

interface DiagnosticErrorsProps {
  errors: DiagnosticError[];
  onClear: () => void;
}

export function DiagnosticErrors({ errors, onClear }: DiagnosticErrorsProps) {
  if (errors.length === 0) {
    return null;
  }

  return (
    <section className="dashboard-card">
      <div className="dashboard-card-header">
        <AlertTriangle size={20} />

        <h2>Ocorrências de diagnóstico</h2>
      </div>

      {errors.map((error, index) => (
        <article key={index} className="dashboard-error-item">
          <strong>
            {error.command} — {error.stage}
          </strong>

          {error.ecuId && <small>ECU {error.ecuId}</small>}

          <p>{error.message}</p>
        </article>
      ))}

      <button
        type="button"
        className="dashboard-button ghost"
        onClick={onClear}
      >
        Limpar ocorrências
      </button>
    </section>
  );
}
