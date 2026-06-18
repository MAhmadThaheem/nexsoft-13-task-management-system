"use client";

import { useState, useEffect, useCallback } from "react";
import { type TaskData, type TaskPriority, type TaskStatus, type UserData } from "@/types";
import {
  X,
  Signal,
  Calendar,
  User2,
  Loader2,
  Trash2,
  CheckCircle2,
  Circle,
  Timer,
  Eye,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSession } from "next-auth/react";

interface TaskDrawerProps {
  task: TaskData | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
  onDeleted: () => void;
  users: UserData[];
}

const STATUS_OPTIONS: { value: TaskStatus; label: string; icon: typeof Circle; color: string }[] = [
  { value: "todo", label: "Todo", icon: Circle, color: "text-zinc-500" },
  { value: "in-progress", label: "In Progress", icon: Timer, color: "text-blue-400" },
  { value: "review", label: "Review", icon: Eye, color: "text-amber-400" },
  { value: "done", label: "Done", icon: CheckCircle2, color: "text-emerald-400" },
];

const PRIORITY_OPTIONS: { value: TaskPriority; label: string; color: string }[] = [
  { value: "urgent", label: "Urgent", color: "text-red-400" },
  { value: "high", label: "High", color: "text-amber-400" },
  { value: "medium", label: "Medium", color: "text-blue-400" },
  { value: "low", label: "Low", color: "text-zinc-500" },
];

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

export function TaskDrawer({
  task,
  isOpen,
  onClose,
  onUpdated,
  onDeleted,
  users,
}: TaskDrawerProps) {
  const { data: session } = useSession();
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState<{ author: string; text: string; time: string }[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [canDelete, setCanDelete] = useState(false);

  // Sync state when task changes
  useEffect(() => {
    if (task) {
      setDescription(task.description ?? "");
      setStatus(task.status);
      setPriority(task.priority);
      setAssigneeId(task.assignee?._id ?? "");
      setDueDate(task.dueDate ? task.dueDate.split("T")[0] : "");
      setIsDirty(false);
      setComments([]);
    }
  }, [task]);

  // Check if user can delete (admin/manager)
  useEffect(() => {
    const role = (session?.user as { role?: string } | undefined)?.role;
    setCanDelete(role === "admin" || role === "manager");
  }, [session]);

  // Escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const markDirty = useCallback(() => setIsDirty(true), []);

  async function handleSave() {
    if (!task || !isDirty) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/tasks/${task._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          status,
          priority,
          assignee: assigneeId || undefined,
          dueDate: dueDate || undefined,
        }),
      });
      if (res.ok) {
        setIsDirty(false);
        onUpdated();
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!task) return;
    if (!confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/tasks/${task._id}`, { method: "DELETE" });
      if (res.ok) {
        onDeleted();
        onClose();
      }
    } finally {
      setIsDeleting(false);
    }
  }

  function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    setComments((prev) => [
      ...prev,
      {
        author: session?.user?.name ?? "You",
        text: comment.trim(),
        time: "Just now",
      },
    ]);
    setComment("");
  }

  const currentStatus = STATUS_OPTIONS.find((s) => s.value === status);
  const StatusIcon = currentStatus?.icon ?? Circle;

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={cn(
          "fixed right-0 top-0 z-50 flex h-full w-full max-w-[520px] flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl transition-transform duration-300 ease-out",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {!task ? null : (
          <>
            {/* Header */}
            <div className="flex items-start justify-between border-b border-zinc-800 px-5 py-4">
              <div className="min-w-0 flex-1 pr-3">
                <p className="mb-1 text-[10px] text-zinc-500">
                  {task.project?.name}
                </p>
                <h2 className="text-sm font-semibold leading-tight tracking-tight text-zinc-50 line-clamp-2">
                  {task.title}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {canDelete && (
                  <button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-red-500/10 hover:text-red-400"
                    title="Delete task"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-zinc-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body — scrollable */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Properties */}
              <div className="grid grid-cols-2 gap-3">
                {/* Status */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-[10px] font-medium uppercase tracking-widest text-zinc-600">
                    <StatusIcon className={cn("h-3 w-3", currentStatus?.color)} />
                    Status
                  </label>
                  <div className="relative">
                    <select
                      value={status}
                      onChange={(e) => {
                        setStatus(e.target.value as TaskStatus);
                        markDirty();
                      }}
                      className="h-8 w-full appearance-none rounded-lg border border-zinc-800 bg-zinc-900 pl-3 pr-7 text-xs text-zinc-100 transition-colors focus:border-blue-500/50 focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s.value} value={s.value} className="bg-zinc-900">
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-zinc-600" />
                  </div>
                </div>

                {/* Priority */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-[10px] font-medium uppercase tracking-widest text-zinc-600">
                    <Signal className="h-3 w-3" />
                    Priority
                  </label>
                  <div className="relative">
                    <select
                      value={priority}
                      onChange={(e) => {
                        setPriority(e.target.value as TaskPriority);
                        markDirty();
                      }}
                      className={cn(
                        "h-8 w-full appearance-none rounded-lg border border-zinc-800 bg-zinc-900 pl-3 pr-7 text-xs transition-colors focus:border-blue-500/50 focus:outline-none",
                        PRIORITY_OPTIONS.find((p) => p.value === priority)?.color
                      )}
                    >
                      {PRIORITY_OPTIONS.map((p) => (
                        <option key={p.value} value={p.value} className="bg-zinc-900 text-zinc-100">
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-zinc-600" />
                  </div>
                </div>

                {/* Assignee */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-[10px] font-medium uppercase tracking-widest text-zinc-600">
                    <User2 className="h-3 w-3" />
                    Assignee
                  </label>
                  <div className="relative">
                    <select
                      value={assigneeId}
                      onChange={(e) => {
                        setAssigneeId(e.target.value);
                        markDirty();
                      }}
                      className="h-8 w-full appearance-none rounded-lg border border-zinc-800 bg-zinc-900 pl-3 pr-7 text-xs text-zinc-100 transition-colors focus:border-blue-500/50 focus:outline-none"
                    >
                      {users.map((u) => (
                        <option key={u._id} value={u._id} className="bg-zinc-900">
                          {u.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-zinc-600" />
                  </div>
                </div>

                {/* Due Date */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-[10px] font-medium uppercase tracking-widest text-zinc-600">
                    <Calendar className="h-3 w-3" />
                    Due date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      markDirty();
                    }}
                    className="h-8 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-100 transition-colors focus:border-blue-500/50 focus:outline-none [color-scheme:dark]"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="mb-2 block text-[10px] font-medium uppercase tracking-widest text-zinc-600">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    markDirty();
                  }}
                  placeholder="Add a description..."
                  rows={4}
                  className="w-full resize-none rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2.5 text-xs leading-relaxed text-zinc-200 placeholder:text-zinc-600 transition-colors focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/20"
                />
              </div>

              {/* Metadata */}
              <div className="flex gap-4 text-[10px] text-zinc-600">
                <span>
                  Created{" "}
                  {new Date(task.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <span>
                  Updated{" "}
                  {new Date(task.updatedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>

              {/* Comments */}
              <div>
                <label className="mb-3 block text-[10px] font-medium uppercase tracking-widest text-zinc-600">
                  Activity
                </label>

                {comments.length === 0 && (
                  <p className="mb-3 text-xs text-zinc-600">No activity yet.</p>
                )}

                {comments.map((c, i) => (
                  <div key={i} className="mb-3 flex gap-2.5">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[9px] font-semibold text-blue-400">
                      {getInitials(c.author)}
                    </div>
                    <div className="flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <span className="text-[11px] font-medium text-zinc-300">
                          {c.author}
                        </span>
                        <span className="text-[10px] text-zinc-600">{c.time}</span>
                      </div>
                      <p className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300">
                        {c.text}
                      </p>
                    </div>
                  </div>
                ))}

                {/* Comment input */}
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[9px] font-semibold text-blue-400">
                    {getInitials(session?.user?.name ?? "?")}
                  </div>
                  <div className="flex flex-1 gap-2">
                    <input
                      type="text"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Add a comment..."
                      className="h-8 flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs text-zinc-50 placeholder:text-zinc-600 transition-colors focus:border-blue-500/50 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!comment.trim()}
                      className="h-8 rounded-lg bg-zinc-800 px-3 text-xs text-zinc-300 transition-colors hover:bg-zinc-700 disabled:opacity-40"
                    >
                      Send
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Footer — Save button */}
            <div className="border-t border-zinc-800 px-5 py-3">
              <button
                onClick={handleSave}
                disabled={!isDirty || isSaving}
                className={cn(
                  "flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-all",
                  isDirty
                    ? "bg-blue-600 text-white hover:bg-blue-500"
                    : "bg-zinc-900 text-zinc-500 cursor-default",
                  isSaving && "opacity-70"
                )}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Saving...
                  </>
                ) : isDirty ? (
                  "Save changes"
                ) : (
                  "No unsaved changes"
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
