"use client";

import { useState, type ReactNode, createContext, useContext } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";

// Context for opening the create-task modal from anywhere (e.g. sidebar button)
interface BoardActionsContextType {
  openCreateModal: () => void;
  setOpenCreateModal: (fn: () => void) => void;
}

export const BoardActionsContext = createContext<BoardActionsContextType>({
  openCreateModal: () => {},
  setOpenCreateModal: () => {},
});

export function useBoardActions() {
  return useContext(BoardActionsContext);
}

interface DashboardShellProps {
  children: ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
}

export function DashboardShell({
  children,
  breadcrumbs,
}: DashboardShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openCreateModalFn, setOpenCreateModalFn] = useState<() => void>(() => () => {});

  return (
    <BoardActionsContext.Provider
      value={{
        openCreateModal: openCreateModalFn,
        setOpenCreateModal: (fn) => setOpenCreateModalFn(() => fn),
      }}
    >
      <div className="flex h-screen overflow-hidden bg-zinc-950">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((prev) => !prev)}
          onNewIssue={openCreateModalFn}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header breadcrumbs={breadcrumbs} />
          <main className="flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
    </BoardActionsContext.Provider>
  );
}
