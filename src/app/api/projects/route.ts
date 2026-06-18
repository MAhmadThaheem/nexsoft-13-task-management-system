import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Project from "@/models/Project";
import User from "@/models/User";
import Task from "@/models/Task";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const projects = await Project.find({}).populate("owner", "name email").lean();
    return NextResponse.json({ projects });
  } catch (error) {
    console.error("GET /api/projects error:", error);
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
    const { name, description } = body;

    if (!name?.trim()) {
      return NextResponse.json({ error: "Project name is required" }, { status: 400 });
    }

    await connectDB();

    const owner = await User.findOne({ email: session.user?.email });
    if (!owner) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const project = await Project.create({
      name: name.trim(),
      description: description?.trim() ?? "",
      owner: owner._id,
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// Seed endpoint — seeds default project + tasks if DB is empty
export async function PUT() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const projectCount = await Project.countDocuments();
    if (projectCount > 0) {
      return NextResponse.json({ message: "Already seeded", seeded: false });
    }

    const users = await User.find({}).lean();
    if (users.length === 0) {
      return NextResponse.json({ message: "No users to seed with", seeded: false });
    }

    const primaryUser = users[0];

    const project = await Project.create({
      name: "AI Automation Platform",
      description: "Core automation engine for AI-driven workflow pipelines",
      owner: primaryUser._id,
    });

    const seedTasks = [
      {
        title: "Integrate LLM context window management",
        description: "Implement sliding window strategy for long-context conversations to prevent token overflow in production.",
        status: "todo",
        priority: "urgent",
        assignee: users[0]._id,
        project: project._id,
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Build web scraper with Playwright",
        description: "Create a robust, headless browser scraper for competitor pricing data with retry logic and proxy rotation.",
        status: "todo",
        priority: "high",
        assignee: users[users.length > 1 ? 1 : 0]._id,
        project: project._id,
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Design prompt chaining architecture",
        description: "Architect a modular prompt chain system supporting parallel execution and conditional branching.",
        status: "todo",
        priority: "medium",
        assignee: users[0]._id,
        project: project._id,
      },
      {
        title: "Set up vector DB embeddings pipeline",
        description: "Configure Pinecone/Weaviate for semantic search over internal documentation corpus.",
        status: "in-progress",
        priority: "urgent",
        assignee: users[users.length > 1 ? 1 : 0]._id,
        project: project._id,
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Implement rate limiting for AI API calls",
        description: "Add token-bucket rate limiter with exponential backoff for OpenAI and Anthropic API clients.",
        status: "in-progress",
        priority: "high",
        assignee: users[0]._id,
        project: project._id,
      },
      {
        title: "Create agent memory persistence layer",
        description: "Build Redis-backed short-term memory store for multi-turn AI agent conversations.",
        status: "review",
        priority: "high",
        assignee: users[users.length > 1 ? 1 : 0]._id,
        project: project._id,
        dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      },
      {
        title: "Optimize transformer inference latency",
        description: "Profile and optimize ONNX runtime inference path; target <200ms p95 latency.",
        status: "review",
        priority: "medium",
        assignee: users[0]._id,
        project: project._id,
      },
      {
        title: "Deploy fine-tuned classification model",
        description: "Package fine-tuned DistilBERT model as a FastAPI microservice with health checks and metrics.",
        status: "done",
        priority: "high",
        assignee: users[users.length > 1 ? 1 : 0]._id,
        project: project._id,
      },
      {
        title: "Write unit tests for data pipeline",
        description: "Add pytest coverage for ETL pipeline stages; target 80% code coverage.",
        status: "done",
        priority: "medium",
        assignee: users[0]._id,
        project: project._id,
      },
      {
        title: "Document API webhook endpoints",
        description: "Write OpenAPI spec for all webhook endpoints with example payloads.",
        status: "done",
        priority: "low",
        assignee: users[users.length > 1 ? 1 : 0]._id,
        project: project._id,
      },
    ];

    await Task.insertMany(seedTasks);

    return NextResponse.json({ message: "Seeded successfully", seeded: true, projectId: project._id });
  } catch (error) {
    console.error("PUT /api/projects (seed) error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
