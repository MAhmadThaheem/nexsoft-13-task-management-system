import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Task from "@/models/Task";
import { Users, ShieldCheck, Code2, Briefcase } from "lucide-react";

async function getTeamData() {
  await connectDB();
  const users = await User.find({}).select("-password").sort({ createdAt: -1 }).lean();

  const usersWithStats = await Promise.all(
    users.map(async (user) => {
      const taskCounts = await Task.aggregate([
        { $match: { assignee: user._id } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]);
      const counts = { todo: 0, "in-progress": 0, review: 0, done: 0 };
      for (const c of taskCounts) {
        const key = c._id as keyof typeof counts;
        if (key in counts) counts[key] = c.count;
      }
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      return { ...user, taskCounts: counts, totalTasks: total };
    })
  );

  return usersWithStats;
}

function getRoleIcon(role: string) {
  switch (role) {
    case "admin":
      return { Icon: ShieldCheck, color: "text-red-400", bg: "bg-red-500/10" };
    case "manager":
      return { Icon: Briefcase, color: "text-amber-400", bg: "bg-amber-500/10" };
    default:
      return { Icon: Code2, color: "text-blue-400", bg: "bg-blue-500/10" };
  }
}

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

export default async function TeamPage() {
  await getServerSession(authOptions);
  const team = await getTeamData();

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-lg font-semibold tracking-tight text-zinc-50">
          Team Members
        </h1>
        <p className="mt-0.5 text-xs text-zinc-500">
          {team.length} member{team.length !== 1 ? "s" : ""} in this workspace
        </p>
      </div>

      {team.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 py-16 text-center">
          <Users className="mb-3 h-8 w-8 text-zinc-700" />
          <p className="text-sm font-medium text-zinc-400">No team members yet</p>
          <p className="mt-1 text-xs text-zinc-600">
            Invite team members to collaborate on tasks
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((member) => {
            const { Icon, color, bg } = getRoleIcon(member.role);
            const completionPct =
              member.totalTasks > 0
                ? Math.round((member.taskCounts.done / member.totalTasks) * 100)
                : 0;

            return (
              <div
                key={member._id.toString()}
                className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 transition-colors hover:border-zinc-700"
              >
                {/* Avatar + name */}
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-blue-400 ring-1 ring-zinc-700">
                    {getInitials(member.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold tracking-tight text-zinc-50">
                      {member.name}
                    </p>
                    <p className="truncate text-xs text-zinc-500">{member.email}</p>
                  </div>
                  <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${bg}`}>
                    <Icon className={`h-3.5 w-3.5 ${color}`} />
                  </div>
                </div>

                {/* Role badge */}
                <div className="mb-4">
                  <span
                    className={`rounded-md px-2 py-1 text-[10px] font-medium capitalize ${color} ${bg}`}
                  >
                    {member.role}
                  </span>
                </div>

                {/* Task stats */}
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Task completion</span>
                  <span className="font-semibold text-emerald-400">{completionPct}%</span>
                </div>
                <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-500"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>

                <div className="flex items-center gap-3 text-[10px] text-zinc-500">
                  <span>{member.totalTasks} total</span>
                  <span className="text-blue-400">{member.taskCounts["in-progress"]} active</span>
                  <span className="text-emerald-400">{member.taskCounts.done} done</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
