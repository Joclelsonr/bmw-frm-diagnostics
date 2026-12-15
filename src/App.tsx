import { Header } from "./components/layout/Header";
import { Sidebar } from "./components/layout/Sidebar";
import { CommandQueueTest } from "./features/connection/components/CommandQueueTest";
// import { ConnectionStatus } from "./features/connection/components/ConnectionStatus";
import { ObdConnectionInfo } from "./features/connection/components/ObdConnectionInfo";
// import { DashboardPage } from "./features/dashboard/DashboardPage";
import { Elm327Terminal } from "./features/diagnostics/components/Elm327Terminal";

function App() {
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="main-container">
        <Header />
        {/* <DashboardPage /> */}
        <ObdConnectionInfo />

        <CommandQueueTest />
        {/* <ConnectionStatus /> */}
        <Elm327Terminal />
      </div>
    </div>
  );
}

export default App;
