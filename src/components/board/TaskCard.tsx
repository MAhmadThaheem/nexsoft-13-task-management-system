"use client";

import { type TaskData, type TaskPriority } from "@/types";
import { Draggable } from "@hello-pangea/dnd";
import { Signal, Calendar, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface TaskCardProps {
  task: TaskData;
  index: number;
  onClick: (task: TaskData) => void;
}

const priorityConfig: Record<
  TaskPriority,
  { color: string; bgColor: string; label: string }
> = {
  urgent: {
    color: "text-red-400",
    bgColor: "bg-red-500/10",
    label: "Urgent",
  },
  high: {
    color: "text-amber-400",
    bgColor: "bg-amber-500/10",
    label: "High",
  },
  medium: {
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
    label: "Medium",
  },
  low: {
    color: "text-zinc-500",
    bgColor: "bg-zinc-500/10",
    label: "Low",
  },
};

function PriorityIcon({ priority }: { priority: TaskPriority }) {
  const config = priorityConfig[priority];
  return (
    <span
      className={cn(
        "flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium",
        config.color,
        config.bgColor
      )}
    >
      <Signal className="h-2.5 w-2.5" />
      {config.label}
    </span>
  );
}

function getDueDateState(dueDate: string) {
  const due = new Date(dueDate);
  const now = new Date();
  const diffDays = Math.ceil(
    (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays < 0) return { label: "Overdue", className: "text-red-400" };
  if (diffDays === 0) return { label: "Due today", className: "text-amber-400" };
  if (diffDays === 1) return { label: "Due tomorrow", className: "text-amber-400" };
  return {
    label: due.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    className: "text-zinc-500",
  };
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function TaskCard({ task, index, onClick }: TaskCardProps) {
  const dueDateState = task.dueDate ? getDueDateState(task.dueDate) : null;

  return (
    <Draggable draggableId={task._id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onClick(task)}
          className={cn(
            "group relative cursor-pointer select-none rounded-lg border border-zinc-800 bg-zinc-900 p-3 transition-all duration-150",
            "hover:border-blue-500/40 hover:shadow-[0_0_20px_rgba(59,130,246,0.08)]",
            snapshot.isDragging &&
              "rotate-[1.5deg] scale-[1.02] border-blue-500/50 shadow-[0_8px_30px_rgba(0,0,0,0.6)] ring-1 ring-blue-500/20"
          )}
          style={provided.draggableProps.style}
        >
          {/* Priority badge */}
          <div className="mb-2.5 flex items-center justify-between">
            <PriorityIcon priority={task.priority} />
            {task.dueDate && dueDateState && (
              <span
                className={cn(
                  "flex items-center gap-1 text-[10px]",
                  dueDateState.className
                )}
              >
                {dueDateState.label === "Overdue" && (
                  <AlertCircle className="h-2.5 w-2.5" />
                )}
                {!["Overdue", "Due today", "Due tomorrow"].includes(
                  dueDateState.label
                ) && <Calendar className="h-2.5 w-2.5" />}
                {dueDateState.label}
              </span>
            )}
          </div>

          {/* Title */}
          <p className="mb-3 text-xs font-medium leading-relaxed tracking-tight text-zinc-100 line-clamp-2 group-hover:text-white">
            {task.title}
          </p>

          {/* Footer: assignee + project */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-zinc-600 truncate max-w-[100px]">
              {task.project?.name}
            </span>
            <div
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[9px] font-semibold text-blue-400 ring-1 ring-zinc-700"
              title={task.assignee?.name}
            >
              {getInitials(task.assignee?.name ?? "?")}
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}
