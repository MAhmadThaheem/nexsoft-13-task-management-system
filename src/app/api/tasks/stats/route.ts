import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Task from "@/models/Task";
import User from "@/models/User";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    // Get task counts by status
    const statusAgg = await Task.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    // Get task counts by priority
    const priorityAgg = await Task.aggregate([
      { $group: { _id: "$priority", count: { $sum: 1 } } },
    ]);

    // Get recent tasks for current user (last 5)
    const currentUser = await User.findOne({ email: session.user?.email }).lean();
    const recentTasks = currentUser
      ? await Task.find({ assignee: currentUser._id })
          .populate("project", "name")
          .sort({ updatedAt: -1 })
          .limit(5)
          .lean()
      : [];

    // Build counts map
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
    const completed = statusCounts.done;

    return NextResponse.json({
      stats: {
        total,
        completed,
        statusCounts,
        priorityCounts,
        recentTasks,
      },
    });
  } catch (error) {
    console.error("GET /api/tasks/stats error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
