import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Task from "@/models/Task";
import User from "@/models/User";
import Project from "@/models/Project";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const assignee = searchParams.get("assignee");
    const project = searchParams.get("project");
    const mine = searchParams.get("mine");

    await connectDB();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (project) filter.project = project;

    if (mine === "true" && session.user?.email) {
      const user = await User.findOne({ email: session.user.email }).lean();
      if (user) filter.assignee = user._id;
    } else if (assignee) {
      filter.assignee = assignee;
    }

    const tasks = await Task.find(filter)
      .populate("assignee", "name email role")
      .populate("project", "name")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ tasks });
  } catch (error) {
    console.error("GET /api/tasks error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { title, description, status, priority, assignee, project, dueDate } = body;

    if (!title?.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    await connectDB();

    // Resolve assignee: use provided or fall back to current user
    let assigneeId = assignee;
    if (!assigneeId && session.user?.email) {
      const user = await User.findOne({ email: session.user.email }).lean();
      if (user) assigneeId = user._id;
    }

    // Resolve project: use provided or use first available
    let projectId = project;
    if (!projectId) {
      const firstProject = await Project.findOne({}).lean();
      if (firstProject) projectId = firstProject._id;
    }

    if (!assigneeId || !projectId) {
      return NextResponse.json(
        { error: "Assignee and project are required" },
        { status: 400 }
      );
    }

    const task = await Task.create({
      title: title.trim(),
      description: description?.trim() ?? "",
      status: status ?? "todo",
      priority: priority ?? "medium",
      assignee: assigneeId,
      project: projectId,
      dueDate: dueDate ? new Date(dueDate) : undefined,
    });

    const populated = await Task.findById(task._id)
      .populate("assignee", "name email role")
      .populate("project", "name")
      .lean();

    return NextResponse.json({ task: populated }, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
