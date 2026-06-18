"use client";

import { type TaskPriority, type UserData } from "@/types";
import { cn } from "@/lib/utils";

interface FilterBarProps {
  users: UserData[];
  selectedPriority: string;
  selectedAssignee: string;
  onPriorityChange: (priority: string) => void;
  onAssigneeChange: (assigneeId: string) => void;
}

const PRIORITIES: { value: TaskPriority | ""; label: string; color: string }[] = [
  { value: "", label: "All priorities", color: "text-zinc-400" },
  { value: "urgent", label: "Urgent", color: "text-red-400" },
  { value: "high", label: "High", color: "text-amber-400" },
  { value: "medium", label: "Medium", color: "text-blue-400" },
  { value: "low", label: "Low", color: "text-zinc-500" },
];

export function FilterBar({
  users,
  selectedPriority,
  selectedAssignee,
  onPriorityChange,
  onAssigneeChange,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Priority filter */}
      <select
        value={selectedPriority}
        onChange={(e) => onPriorityChange(e.target.value)}
        className={cn(
          "h-7 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 text-xs transition-colors focus:border-blue-500/50 focus:outline-none",
          selectedPriority
            ? PRIORITIES.find((p) => p.value === selectedPriority)?.color
            : "text-zinc-400"
        )}
      >
        {PRIORITIES.map((p) => (
          <option key={p.value} value={p.value} className="text-zinc-100 bg-zinc-900">
            {p.label}
          </option>
        ))}
      </select>

      {/* Assignee filter */}
      <select
        value={selectedAssignee}
        onChange={(e) => onAssigneeChange(e.target.value)}
        className="h-7 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 text-xs text-zinc-400 transition-colors focus:border-blue-500/50 focus:outline-none"
      >
        <option value="">All assignees</option>
        {users.map((u) => (
          <option key={u._id} value={u._id} className="text-zinc-100 bg-zinc-900">
            {u.name}
          </option>
        ))}
      </select>

      {/* Clear filters */}
      {(selectedPriority || selectedAssignee) && (
        <button
          onClick={() => {
            onPriorityChange("");
            onAssigneeChange("");
          }}
          className="h-7 rounded-md border border-zinc-800 px-2.5 text-xs text-zinc-500 transition-colors hover:border-zinc-700 hover:text-zinc-300"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
