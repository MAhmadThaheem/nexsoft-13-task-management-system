export type TaskStatus = "todo" | "in-progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type UserRole = "admin" | "manager" | "developer";

export interface PopulatedUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface PopulatedProject {
  _id: string;
  name: string;
  description?: string;
}

export interface TaskData {
  _id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: PopulatedUser;
  project: PopulatedProject;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserData {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface ProjectData {
  _id: string;
  name: string;
  description: string;
  owner: PopulatedUser;
  createdAt: string;
}
