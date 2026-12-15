import { useContext } from "react";

import { ObdConnectionContext } from "../context/obd-connection.context";

export function useObdConnection() {
  const context = useContext(ObdConnectionContext);

  if (!context) {
    throw new Error(
      "useObdConnection deve ser utilizado dentro de ObdConnectionProvider.",
    );
  }

  return context;
}
