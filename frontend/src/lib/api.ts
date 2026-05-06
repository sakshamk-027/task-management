import type {
  Invitation,
  Member,
  Project,
  ProjectInvitation,
  ProjectRole,
  Task,
  TaskPriority,
  TaskStatus,
  User,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TOKEN_KEY = "stride_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token === null) window.localStorage.removeItem(TOKEN_KEY);
  else window.localStorage.setItem(TOKEN_KEY, token);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${API_URL}/api${path}`, { ...init, headers });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message =
      (data && (data.detail || data.message)) ||
      `Request failed with status ${res.status}`;
    throw new ApiError(res.status, typeof message === "string" ? message : JSON.stringify(message));
  }
  return data as T;
}

export const api = {
  auth: {
    signup: (body: { email: string; password: string; full_name: string }) =>
      request<{ access_token: string; token_type: string }>("/auth/signup", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    login: (body: { email: string; password: string }) =>
      request<{ access_token: string; token_type: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    me: () => request<User>("/auth/me"),
  },
  users: {
    search: (q: string) =>
      request<User[]>(`/users/search?q=${encodeURIComponent(q)}`),
  },
  projects: {
    list: () => request<Project[]>("/projects"),
    create: (body: { name: string; description?: string | null }) =>
      request<Project>("/projects", { method: "POST", body: JSON.stringify(body) }),
    get: (id: string) => request<Project>(`/projects/${id}`),
    update: (id: string, body: { name?: string; description?: string | null }) =>
      request<Project>(`/projects/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    delete: (id: string) => request<void>(`/projects/${id}`, { method: "DELETE" }),

    listMembers: (id: string) => request<Member[]>(`/projects/${id}/members`),
    updateMemberRole: (id: string, userId: string, role: ProjectRole) =>
      request<Member>(`/projects/${id}/members/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }),
    removeMember: (id: string, userId: string) =>
      request<void>(`/projects/${id}/members/${userId}`, { method: "DELETE" }),

    listInvitations: (id: string) =>
      request<ProjectInvitation[]>(`/projects/${id}/invitations`),
    invite: (id: string, body: { email: string; role: ProjectRole }) =>
      request<Invitation>(`/projects/${id}/invitations`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    cancelInvitation: (id: string, invitationId: string) =>
      request<void>(`/projects/${id}/invitations/${invitationId}`, { method: "DELETE" }),
  },
  invitations: {
    list: () => request<Invitation[]>("/invitations"),
    accept: (invitationId: string) =>
      request<Project>(`/invitations/${invitationId}/accept`, { method: "POST" }),
    decline: (invitationId: string) =>
      request<void>(`/invitations/${invitationId}/decline`, { method: "POST" }),
  },
  tasks: {
    list: (projectId: string) => request<Task[]>(`/projects/${projectId}/tasks`),
    create: (
      projectId: string,
      body: {
        title: string;
        description?: string | null;
        status?: TaskStatus;
        priority?: TaskPriority;
        assignee_id?: string | null;
        due_date?: string | null;
      },
    ) =>
      request<Task>(`/projects/${projectId}/tasks`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    update: (
      taskId: string,
      body: Partial<{
        title: string;
        description: string | null;
        status: TaskStatus;
        priority: TaskPriority;
        assignee_id: string | null;
        due_date: string | null;
        position: number;
      }>,
    ) =>
      request<Task>(`/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    delete: (taskId: string) => request<void>(`/tasks/${taskId}`, { method: "DELETE" }),
  },
};
