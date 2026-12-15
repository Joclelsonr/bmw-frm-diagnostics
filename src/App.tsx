// import "./App.css";
import { Header } from "./components/layout/Header";
import { Sidebar } from "./components/layout/Sidebar";
import { DashboardPage } from "./features/dashboard/DashboardPage";

function App() {
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="main-container">
        <Header />
        <DashboardPage />
      </div>
    </div>
  );
}

export default App;
