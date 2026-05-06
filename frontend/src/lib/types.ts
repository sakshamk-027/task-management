export type ProjectRole = "admin" | "member";

export type TaskStatus = "todo" | "in_progress" | "in_review" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export const TASK_STATUSES: TaskStatus[] = ["todo", "in_progress", "in_review", "done"];

export const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  in_review: "In review",
  done: "Done",
};

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export interface User {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  created_at: string;
  updated_at: string;
  role: ProjectRole;
}

export interface Member {
  id: string;
  user: User;
  role: ProjectRole;
  joined_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: User | null;
  creator: User;
  due_date: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

/** Invitation as the invitee sees it (on their dashboard). */
export interface Invitation {
  id: string;
  role: ProjectRole;
  created_at: string;
  project: ProjectSummary;
  inviter: User;
}

/** Invitation as the project's admin sees it (in the members panel). */
export interface ProjectInvitation {
  id: string;
  role: ProjectRole;
  created_at: string;
  invitee: User;
  inviter: User;
}
