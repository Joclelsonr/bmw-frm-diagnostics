import { CarFront } from "lucide-react";

import { formatTimestamp } from "../utils/dashboard.utils";

import type { VinReading } from "../../diagnostics/types/vin.types";

interface VehicleInfoCardProps {
  vin: VinReading[];
  timestamp: number | null;
}

export function VehicleInfoCard({ vin, timestamp }: VehicleInfoCardProps) {
  return (
    <section className="dashboard-card">
      <div className="dashboard-card-header">
        <CarFront size={20} />

        <h2>Identificação do veículo</h2>
      </div>

      {vin.length === 0 ? (
        <div className="dashboard-empty">
          <CarFront size={32} />

          <strong>Veículo não identificado</strong>

          <p>Execute uma consulta para identificar o número do chassi.</p>
        </div>
      ) : (
        vin.map((reading, index) => (
          <div
            key={`${reading.ecuId}-${index}`}
            className="dashboard-vehicle-info"
          >
            <span>Número do chassi (VIN)</span>

            <strong className="dashboard-vin">{reading.vin}</strong>

            <div className="dashboard-vehicle-details">
              <div>
                <span>WMI</span>
                <strong>{reading.wmi}</strong>
              </div>

              <div>
                <span>VDS</span>
                <strong>{reading.vds}</strong>
              </div>

              <div>
                <span>VIS</span>
                <strong>{reading.vis}</strong>
              </div>

              <div>
                <span>ECU</span>
                <strong>{reading.ecuId}</strong>
              </div>
            </div>
          </div>
        ))
      )}

      <footer className="dashboard-card-footer">
        Última consulta: {formatTimestamp(timestamp)}
      </footer>
    </section>
  );
}
