import { createContext } from "react";

import type { useObdController } from "../hooks/useObdController";

export type ObdConnectionContextValue = ReturnType<typeof useObdController>;

export const ObdConnectionContext =
  createContext<ObdConnectionContextValue | null>(null);
