"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useCurrentProject } from "@/lib/current-project-context";
import type { Member, Project, Task, TaskStatus } from "@/lib/types";
import { KanbanBoard } from "@/components/kanban/KanbanBoard";
import { TaskModal } from "@/components/TaskModal";
import { MembersPanel } from "@/components/MembersPanel";

export default function ProjectBoardPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const router = useRouter();
  const { user } = useAuth();
  const { setCurrent } = useCurrentProject();

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [creatingFor, setCreatingFor] = useState<TaskStatus | null>(null);
  const [showMembers, setShowMembers] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [p, t, m] = await Promise.all([
        api.projects.get(projectId),
        api.tasks.list(projectId),
        api.projects.listMembers(projectId),
      ]);
      setProject(p);
      setCurrent(p);
      setTasks(t);
      setMembers(m);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        router.replace("/projects");
        return;
      }
      setError(err instanceof ApiError ? err.message : "Failed to load project");
    } finally {
      setLoading(false);
    }
  }, [projectId, router, setCurrent]);

  useEffect(() => {
    refresh();
    return () => {
      setCurrent(null);
    };
  }, [refresh, setCurrent]);

  const isAdmin = project?.role === "admin";

  async function handleMove(taskId: string, status: TaskStatus, position: number) {
    const snapshot = tasks;
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status, position } : t)),
    );
    try {
      await api.tasks.update(taskId, { status, position });
    } catch (err) {
      setTasks(snapshot);
      throw err;
    }
  }

  async function handleDelete() {
    if (!project || !isAdmin) return;
    if (!confirm(`Delete project "${project.name}"? All tasks will be removed.`)) return;
    try {
      await api.projects.delete(project.id);
      router.replace("/projects");
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed to delete project");
    }
  }

  if (loading) {
    return <div className="px-8 py-8 text-sm text-ink-dim">Loading…</div>;
  }
  if (error || !project || !user) {
    return (
      <div className="px-8 py-8">
        <div className="text-sm text-priority-urgent">{error ?? "Project not found"}</div>
        <Link href="/projects" className="text-sm text-accent mt-2 inline-block">
          ← Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="px-8 py-6">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="min-w-0">
          <Link href="/projects" className="text-xs text-ink-mute hover:text-ink">
            ← Projects
          </Link>
          <h1 className="text-xl font-semibold tracking-tight mt-1 truncate">
            {project.name}
          </h1>
          {project.description && (
            <p className="text-sm text-ink-dim mt-1 line-clamp-2 max-w-2xl">
              {project.description}
            </p>
          )}
        </div>
        <div className="flex gap-2 shrink-0">
          <button onClick={() => setShowMembers(true)} className="btn-outline">
            Members
          </button>
          {isAdmin && (
            <>
              <button
                onClick={() => setCreatingFor("todo")}
                className="btn-primary"
              >
                New task
              </button>
              <button
                onClick={handleDelete}
                className="btn-ghost text-priority-urgent hover:bg-priority-urgent/10"
                title="Delete project"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      <KanbanBoard
        tasks={tasks}
        currentUserId={user.id}
        isAdmin={!!isAdmin}
        onMove={handleMove}
        onTaskClick={(t) => setEditingTask(t)}
        onAddTask={isAdmin ? (s) => setCreatingFor(s) : undefined}
      />

      {creatingFor !== null && (
        <TaskModal
          projectId={project.id}
          members={members}
          isAdmin={!!isAdmin}
          currentUserId={user.id}
          defaultStatus={creatingFor}
          onClose={() => setCreatingFor(null)}
          onSaved={async () => {
            setCreatingFor(null);
            await refresh();
          }}
        />
      )}

      {editingTask && (
        <TaskModal
          projectId={project.id}
          members={members}
          isAdmin={!!isAdmin}
          currentUserId={user.id}
          initial={editingTask}
          onClose={() => setEditingTask(null)}
          onSaved={async () => {
            setEditingTask(null);
            await refresh();
          }}
        />
      )}

      {showMembers && (
        <MembersPanel
          projectId={project.id}
          isAdmin={!!isAdmin}
          ownerId={project.owner_id}
          currentUserId={user.id}
          onClose={() => setShowMembers(false)}
        />
      )}
    </div>
  );
}
