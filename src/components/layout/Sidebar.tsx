import { Settings, Wrench } from "lucide-react";

import { menuItems } from "../../constants/menu";

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Wrench size={23} />
        </div>

        <div>
          <h1>BMW Diagnostics</h1>
          <span>FRM TOOLKIT</span>
        </div>
      </div>

      <div className="sidebar-section">
        <span className="sidebar-label">MENU PRINCIPAL</span>

        <nav className="sidebar-nav">
          {menuItems.map(({ label, icon: Icon, active }) => (
            <button
              key={label}
              className={`nav-item ${active ? "active" : ""}`}
              disabled={!active}
              title={active ? label : "Disponível em uma próxima etapa"}
            >
              <Icon size={19} />
              <span>{label}</span>
              {!active && <span className="coming-soon">Em breve</span>}
            </button>
          ))}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <button className="nav-item" disabled>
          <Settings size={19} />
          <span>Configurações</span>
        </button>

        <div className="sidebar-version">
          <span className="status-dot" />
          Ambiente local
          <span className="version">v0.1.0</span>
        </div>
      </div>
    </aside>
  );
}
