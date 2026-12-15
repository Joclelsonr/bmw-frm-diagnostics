import { Bluetooth, Menu } from "lucide-react";

export function Header() {
  return (
    <header className="header">
      <div className="header-title">
        <button className="mobile-menu" aria-label="Abrir menu">
          <Menu size={21} />
        </button>

        <div>
          <span className="breadcrumb">BMW Diagnostics /</span>
          <h2>Dashboard</h2>
        </div>
      </div>

      <div className="header-status">
        <span className="connection-indicator">
          <Bluetooth size={16} />
          Não conectado
        </span>

        <div className="user-avatar">JD</div>
      </div>
    </header>
  );
}
