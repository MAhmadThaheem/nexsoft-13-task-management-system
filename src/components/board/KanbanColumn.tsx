"use client";

import { type TaskData, type TaskStatus } from "@/types";
import { Droppable } from "@hello-pangea/dnd";
import { TaskCard } from "./TaskCard";
import { cn } from "@/lib/utils";
import {
  Circle,
  Timer,
  Eye,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";

interface ColumnConfig {
  label: string;
  icon: LucideIcon;
  iconColor: string;
  dotColor: string;
}

const COLUMN_CONFIG: Record<TaskStatus, ColumnConfig> = {
  todo: {
    label: "Todo",
    icon: Circle,
    iconColor: "text-zinc-500",
    dotColor: "bg-zinc-500",
  },
  "in-progress": {
    label: "In Progress",
    icon: Timer,
    iconColor: "text-blue-400",
    dotColor: "bg-blue-400",
  },
  review: {
    label: "Review",
    icon: Eye,
    iconColor: "text-amber-400",
    dotColor: "bg-amber-400",
  },
  done: {
    label: "Done",
    icon: CheckCircle2,
    iconColor: "text-emerald-400",
    dotColor: "bg-emerald-400",
  },
};

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: TaskData[];
  onCardClick: (task: TaskData) => void;
}

export function KanbanColumn({ status, tasks, onCardClick }: KanbanColumnProps) {
  const config = COLUMN_CONFIG[status];
  const Icon = config.icon;

  return (
    <div className="flex min-w-[280px] max-w-[320px] flex-1 flex-col">
      {/* Column Header */}
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Icon className={cn("h-3.5 w-3.5", config.iconColor)} />
          <span className="text-xs font-semibold tracking-tight text-zinc-200">
            {config.label}
          </span>
          <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-zinc-800 px-1.5 text-[10px] font-medium text-zinc-400">
            {tasks.length}
          </span>
        </div>
      </div>

      {/* Droppable area */}
      <Droppable droppableId={status}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={cn(
              "flex min-h-[120px] flex-1 flex-col gap-2 rounded-xl border border-transparent p-2 transition-colors duration-200",
              snapshot.isDraggingOver
                ? "border-blue-500/20 bg-blue-500/[0.04]"
                : "bg-zinc-900/40"
            )}
          >
            {tasks.map((task, index) => (
              <TaskCard
                key={task._id}
                task={task}
                index={index}
                onClick={onCardClick}
              />
            ))}
            {provided.placeholder}

            {tasks.length === 0 && !snapshot.isDraggingOver && (
              <div className="flex flex-1 items-center justify-center py-8">
                <p className="text-[10px] text-zinc-700">Drop tasks here</p>
              </div>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
}
