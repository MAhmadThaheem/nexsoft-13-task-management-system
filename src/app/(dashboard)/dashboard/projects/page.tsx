import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Project from "@/models/Project";
import Task from "@/models/Task";
import { FolderKanban, Plus } from "lucide-react";
import Link from "next/link";

async function getProjects() {
  await connectDB();
  const projects = await Project.find({})
    .populate("owner", "name email")
    .sort({ createdAt: -1 })
    .lean();

  // Get task counts per project
  const projectsWithCounts = await Promise.all(
    projects.map(async (project) => {
      const taskCounts = await Task.aggregate([
        { $match: { project: project._id } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]);
      const counts = { todo: 0, "in-progress": 0, review: 0, done: 0 };
      for (const c of taskCounts) {
        const key = c._id as keyof typeof counts;
        if (key in counts) counts[key] = c.count;
      }
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      return { ...project, taskCounts: counts, total };
    })
  );

  return projectsWithCounts;
}

export default async function ProjectsPage() {
  await getServerSession(authOptions);
  const projects = await getProjects();

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-50">
            Projects
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500">
            {projects.length} project{projects.length !== 1 ? "s" : ""} in this workspace
          </p>
        </div>
        <button className="flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white transition-colors hover:bg-blue-500">
          <Plus className="h-3.5 w-3.5" />
          New project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 py-16 text-center">
          <FolderKanban className="mb-3 h-8 w-8 text-zinc-700" />
          <p className="text-sm font-medium text-zinc-400">No projects yet</p>
          <p className="mt-1 text-xs text-zinc-600">
            Create an issue on the board to auto-generate a project
          </p>
          <Link
            href="/dashboard/issues"
            className="mt-4 text-xs text-blue-500 hover:text-blue-400"
          >
            Go to board →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const completionPct =
              project.total > 0
                ? Math.round((project.taskCounts.done / project.total) * 100)
                : 0;
            // @ts-expect-error populated owner
            const ownerName = project.owner?.name ?? "Unknown";

            return (
              <div
                key={project._id.toString()}
                className="group rounded-xl border border-zinc-800 bg-zinc-900 p-5 transition-colors hover:border-zinc-700"
              >
                <div className="mb-3 flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                      <FolderKanban className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold tracking-tight text-zinc-50">
                        {project.name}
                      </h2>
                      <p className="text-[10px] text-zinc-500">by {ownerName}</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-emerald-400">
                    {completionPct}%
                  </span>
                </div>

                {project.description && (
                  <p className="mb-3 text-xs leading-relaxed text-zinc-500 line-clamp-2">
                    {project.description}
                  </p>
                )}

                {/* Progress bar */}
                <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-500"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>

                {/* Task count breakdown */}
                <div className="flex items-center gap-3 text-[10px] text-zinc-500">
                  <span>{project.total} issues</span>
                  <span className="text-blue-400">
                    {project.taskCounts["in-progress"]} active
                  </span>
                  <span className="text-emerald-400">
                    {project.taskCounts.done} done
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
