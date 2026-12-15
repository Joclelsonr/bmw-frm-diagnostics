import { ObdConnectionContext } from "./obd-connection.context";

import { useObdController } from "../hooks/useObdController";

import type { ReactNode } from "react";

interface ObdConnectionProviderProps {
  children: ReactNode;
}

export function ObdConnectionProvider({
  children,
}: ObdConnectionProviderProps) {
  const connection = useObdController();

  return (
    <ObdConnectionContext.Provider value={connection}>
      {children}
    </ObdConnectionContext.Provider>
  );
}
