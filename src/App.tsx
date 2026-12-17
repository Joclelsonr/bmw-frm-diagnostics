import { DashboardPage } from "./features/dashboard/DashboardPage";
import { ObdOperationManagerTest } from "./features/connection/components/ObdOperationManagerTest";

export default function App() {
  return (
    <>
      <ObdOperationManagerTest />

      <DashboardPage />
    </>
  );

  // return <DashboardPage />;
}
