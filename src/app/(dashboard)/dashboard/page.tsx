import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Task from "@/models/Task";
import User from "@/models/User";
import {
  CheckCircle2,
  Circle,
  Timer,
  Eye,
  Signal,
  TrendingUp,
  Users,
  FolderKanban,
  Calendar,
} from "lucide-react";
import Link from "next/link";

async function getDashboardData(userEmail: string) {
  await connectDB();

  const currentUser = await User.findOne({ email: userEmail }).lean();

  const [statusAgg, priorityAgg, recentTasks, totalUsers] = await Promise.all([
    Task.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Task.aggregate([{ $group: { _id: "$priority", count: { $sum: 1 } } }]),
    currentUser
      ? Task.find({ assignee: currentUser._id })
          .populate("project", "name")
          .sort({ updatedAt: -1 })
          .limit(6)
          .lean()
      : [],
    User.countDocuments(),
  ]);

  const statusCounts = { todo: 0, "in-progress": 0, review: 0, done: 0 };
  for (const item of statusAgg) {
    const key = item._id as keyof typeof statusCounts;
    if (key in statusCounts) statusCounts[key] = item.count;
  }

  const priorityCounts = { low: 0, medium: 0, high: 0, urgent: 0 };
  for (const item of priorityAgg) {
    const key = item._id as keyof typeof priorityCounts;
    if (key in priorityCounts) priorityCounts[key] = item.count;
  }

  const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  return { statusCounts, priorityCounts, total, recentTasks, totalUsers };
}

function getStatusBadgeClasses(status: string) {
  switch (status) {
    case "done":
      return "text-emerald-400 bg-emerald-500/10";
    case "in-progress":
      return "text-blue-400 bg-blue-500/10";
    case "review":
      return "text-amber-400 bg-amber-500/10";
    default:
      return "text-zinc-500 bg-zinc-500/10";
  }
}

function getPriorityColor(priority: string) {
  switch (priority) {
    case "urgent":
      return "text-red-400";
    case "high":
      return "text-amber-400";
    case "medium":
      return "text-blue-400";
    default:
      return "text-zinc-500";
  }
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const firstName = session?.user?.name?.split(" ")[0] ?? "there";
  const userEmail = session?.user?.email ?? "";

  const { statusCounts, priorityCounts, total, recentTasks, totalUsers } =
    await getDashboardData(userEmail);

  const completionPct = total > 0 ? Math.round((statusCounts.done / total) * 100) : 0;
  const openCount = statusCounts.todo + statusCounts["in-progress"] + statusCounts.review;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-50">
            Good to see you, {firstName} 👋
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            Here&apos;s an overview of your workspace&apos;s progress today.
          </p>
        </div>
        <Link
          href="/dashboard/issues"
          className="flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white transition-colors hover:bg-blue-500"
        >
          <FolderKanban className="h-3.5 w-3.5" />
          Open board
        </Link>
      </div>

      {/* Completion progress */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-semibold tracking-tight text-zinc-50">
              Sprint Progress
            </span>
          </div>
          <span className="text-xs text-zinc-500">{total} total issues</span>
        </div>
        <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-700"
            style={{ width: `${completionPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-zinc-500">
            {statusCounts.done} completed · {openCount} remaining
          </span>
          <span className="text-sm font-semibold tracking-tight text-emerald-400">
            {completionPct}%
          </span>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Todo",
            value: statusCounts.todo,
            icon: Circle,
            color: "text-zinc-400",
            bg: "bg-zinc-500/10",
          },
          {
            label: "In Progress",
            value: statusCounts["in-progress"],
            icon: Timer,
            color: "text-blue-400",
            bg: "bg-blue-500/10",
          },
          {
            label: "In Review",
            value: statusCounts.review,
            icon: Eye,
            color: "text-amber-400",
            bg: "bg-amber-500/10",
          },
          {
            label: "Completed",
            value: statusCounts.done,
            icon: CheckCircle2,
            color: "text-emerald-400",
            bg: "bg-emerald-500/10",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900 p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs text-zinc-500">{stat.label}</span>
              <div className={`rounded-lg p-1.5 ${stat.bg}`}>
                <stat.icon className={`h-3.5 w-3.5 ${stat.color}`} />
              </div>
            </div>
            <p className="text-3xl font-bold tracking-tight text-zinc-50">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Bottom grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Priority breakdown */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 lg:col-span-1">
          <div className="mb-4 flex items-center gap-2">
            <Signal className="h-4 w-4 text-blue-400" />
            <h2 className="text-sm font-semibold tracking-tight text-zinc-50">
              By Priority
            </h2>
          </div>
          <div className="space-y-3">
            {[
              { key: "urgent", label: "Urgent", color: "bg-red-500" },
              { key: "high", label: "High", color: "bg-amber-500" },
              { key: "medium", label: "Medium", color: "bg-blue-500" },
              { key: "low", label: "Low", color: "bg-zinc-600" },
            ].map((p) => {
              const count = priorityCounts[p.key as keyof typeof priorityCounts];
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={p.key}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs text-zinc-400">{p.label}</span>
                    <span className="text-xs font-semibold text-zinc-200">
                      {count}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className={`h-full rounded-full ${p.color} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* My Recent Tasks */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-semibold tracking-tight text-zinc-50">
                My Recent Issues
              </h2>
            </div>
            <Link
              href="/dashboard/issues"
              className="text-[10px] text-blue-500 transition-colors hover:text-blue-400"
            >
              View all →
            </Link>
          </div>

          {recentTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Circle className="mb-2 h-6 w-6 text-zinc-700" />
              <p className="text-xs text-zinc-500">No issues assigned to you yet</p>
              <Link
                href="/dashboard/issues"
                className="mt-2 text-xs text-blue-500 hover:text-blue-400"
              >
                Go to board
              </Link>
            </div>
          ) : (
            <div className="space-y-1.5">
              {recentTasks.map((task) => (
                <div
                  key={task._id.toString()}
                  className="flex items-center justify-between rounded-lg border border-zinc-800/60 bg-zinc-900/50 px-3 py-2.5 transition-colors hover:border-zinc-700"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Signal
                      className={`h-3 w-3 shrink-0 ${getPriorityColor(task.priority)}`}
                    />
                    <span className="truncate text-xs text-zinc-200">
                      {task.title}
                    </span>
                  </div>
                  <div className="ml-3 flex shrink-0 items-center gap-2">
                    {/* @ts-expect-error populated project */}
                    {task.project?.name && (
                      <span className="hidden text-[10px] text-zinc-600 sm:block">
                        {/* @ts-expect-error populated project */}
                        {task.project.name}
                      </span>
                    )}
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize ${getStatusBadgeClasses(task.status)}`}
                    >
                      {task.status.replace("-", " ")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Team snapshot */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-zinc-400" />
            <h2 className="text-sm font-semibold tracking-tight text-zinc-50">
              Team
            </h2>
          </div>
          <Link
            href="/dashboard/team"
            className="text-[10px] text-blue-500 transition-colors hover:text-blue-400"
          >
            View all →
          </Link>
        </div>
        <p className="mt-2 text-xs text-zinc-500">
          <span className="font-semibold text-zinc-200">{totalUsers}</span>{" "}
          team member{totalUsers !== 1 ? "s" : ""} in this workspace
        </p>
      </div>
    </div>
  );
}
