"use client";

import { createContext, useContext, useState } from "react";
import type { Project } from "./types";

interface CurrentProjectState {
  current: Project | null;
  setCurrent: (project: Project | null) => void;
}

const CurrentProjectContext = createContext<CurrentProjectState | null>(null);

export function CurrentProjectProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<Project | null>(null);
  return (
    <CurrentProjectContext.Provider value={{ current, setCurrent }}>
      {children}
    </CurrentProjectContext.Provider>
  );
}

export function useCurrentProject(): CurrentProjectState {
  const ctx = useContext(CurrentProjectContext);
  if (!ctx) throw new Error("useCurrentProject must be used within CurrentProjectProvider");
  return ctx;
}
