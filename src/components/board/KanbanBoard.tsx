"use client";

import { useState, useEffect, useCallback } from "react";
import { DragDropContext, type DropResult } from "@hello-pangea/dnd";
import { type TaskData, type TaskStatus, type UserData } from "@/types";
import { KanbanColumn } from "./KanbanColumn";
import { CreateTaskModal } from "./CreateTaskModal";
import { TaskDrawer } from "./TaskDrawer";
import { FilterBar } from "./FilterBar";
import { Plus, RefreshCw, LayoutGrid } from "lucide-react";
import { useBoardActions } from "@/components/layout/DashboardShell";

const STATUSES: TaskStatus[] = ["todo", "in-progress", "review", "done"];

export function KanbanBoard() {
  const { setOpenCreateModal } = useBoardActions();
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [users, setUsers] = useState<UserData[]>([]);
  const [projects, setProjects] = useState<{ _id: string; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskData | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState("");
  const [selectedAssignee, setSelectedAssignee] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchAll = useCallback(async (showRefreshSpinner = false) => {
    if (showRefreshSpinner) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      // Fetch tasks, users, and projects in parallel
      const [tasksRes, usersRes, projectsRes] = await Promise.all([
        fetch("/api/tasks"),
        fetch("/api/users"),
        fetch("/api/projects"),
      ]);

      const [tasksData, usersData, projectsData] = await Promise.all([
        tasksRes.json(),
        usersRes.json(),
        projectsRes.json(),
      ]);

      setTasks(tasksData.tasks ?? []);
      setUsers(usersData.users ?? []);
      setProjects(projectsData.projects ?? []);

      // Auto-seed if no projects exist
      if ((projectsData.projects ?? []).length === 0) {
        await fetch("/api/projects", { method: "PUT" });
        // Re-fetch after seeding
        const [t2, p2] = await Promise.all([
          fetch("/api/tasks").then((r) => r.json()),
          fetch("/api/projects").then((r) => r.json()),
        ]);
        setTasks(t2.tasks ?? []);
        setProjects(p2.projects ?? []);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Register openCreateModal with DashboardShell context (for sidebar button)
  useEffect(() => {
    setOpenCreateModal(() => setIsModalOpen(true));
  }, [setOpenCreateModal]);


  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        e.key === "c" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        setIsModalOpen(true);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Filter tasks
  const filteredTasks = tasks.filter((task) => {
    if (selectedPriority && task.priority !== selectedPriority) return false;
    if (selectedAssignee && task.assignee?._id !== selectedAssignee) return false;
    return true;
  });

  // Group tasks by status
  const tasksByStatus = STATUSES.reduce(
    (acc, status) => {
      acc[status] = filteredTasks.filter((t) => t.status === status);
      return acc;
    },
    {} as Record<TaskStatus, TaskData[]>
  );

  async function handleDragEnd(result: DropResult) {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    )
      return;

    const newStatus = destination.droppableId as TaskStatus;

    // Optimistic update
    setTasks((prev) =>
      prev.map((task) =>
        task._id === draggableId ? { ...task, status: newStatus } : task
      )
    );

    // Persist to DB
    try {
      await fetch(`/api/tasks/${draggableId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch {
      // Revert on failure
      fetchAll();
    }
  }

  function handleCardClick(task: TaskData) {
    setSelectedTask(task);
    setIsDrawerOpen(true);
  }

  function handleTaskUpdated() {
    fetchAll(true);
    // Also refresh the selected task in drawer
    if (selectedTask) {
      fetch(`/api/tasks/${selectedTask._id}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.task) setSelectedTask(data.task);
        });
    }
  }

  function handleTaskDeleted() {
    fetchAll(true);
    setIsDrawerOpen(false);
    setSelectedTask(null);
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-800 border-t-blue-500" />
          <p className="text-xs text-zinc-500">Loading board...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Top toolbar */}
      <div className="flex items-center justify-between border-b border-zinc-800/60 px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
            <LayoutGrid className="h-3.5 w-3.5" />
            Board
          </div>
          <div className="h-3.5 w-px bg-zinc-800" />
          <FilterBar
            users={users}
            selectedPriority={selectedPriority}
            selectedAssignee={selectedAssignee}
            onPriorityChange={setSelectedPriority}
            onAssigneeChange={setSelectedAssignee}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchAll(true)}
            disabled={isRefreshing}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-800 text-zinc-500 transition-colors hover:border-zinc-700 hover:text-zinc-300"
            title="Refresh board"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex h-7 items-center gap-1.5 rounded-md bg-blue-600 px-3 text-xs font-medium text-white transition-colors hover:bg-blue-500"
          >
            <Plus className="h-3.5 w-3.5" />
            New issue
            <kbd className="ml-1 rounded border border-blue-500/30 bg-blue-700/40 px-1 text-[10px] text-blue-300">
              C
            </kbd>
          </button>
        </div>
      </div>

      {/* Kanban board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="flex h-full min-w-max gap-4 p-6">
            {STATUSES.map((status) => (
              <KanbanColumn
                key={status}
                status={status}
                tasks={tasksByStatus[status]}
                onCardClick={handleCardClick}
              />
            ))}
          </div>
        </DragDropContext>
      </div>

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => fetchAll(true)}
        users={users}
        projects={projects}
      />

      {/* Task Drawer */}
      <TaskDrawer
        task={selectedTask}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onUpdated={handleTaskUpdated}
        onDeleted={handleTaskDeleted}
        users={users}
      />
    </>
  );
}
