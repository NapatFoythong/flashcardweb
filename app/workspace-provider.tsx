"use client";
import { createContext, useContext, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useWorkspaceController } from "./hooks/use-workspace";
import { modeFromPath } from "../lib/routes";
import AppShell from "./components/app-shell";
type WorkspaceState = ReturnType<typeof useWorkspaceController>;
const WorkspaceContext = createContext<WorkspaceState | null>(null);
export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("WorkspaceProvider is required");
  return context;
}
export default function WorkspaceProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const state = useWorkspaceController(modeFromPath(pathname));
  return (
    <WorkspaceContext.Provider value={state}>
      <AppShell>{children}</AppShell>
    </WorkspaceContext.Provider>
  );
}
