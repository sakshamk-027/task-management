"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Project, Task } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";
import { InvitationsCard } from "@/components/InvitationsCard";

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const projects = await api.projects.list();
    setProjects(projects);
    const taskLists = await Promise.all(
      projects.map((p) => api.tasks.list(p.id).catch(() => [] as Task[])),
    );
    setTasks(taskLists.flat());
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      await load();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const open = tasks.filter((t) => t.status !== "done");
    const overdue = open.filter(
      (t) => t.due_date && new Date(t.due_date) < today,
    ).length;
    const byStatus = {
      todo: tasks.filter((t) => t.status === "todo").length,
      in_progress: tasks.filter((t) => t.status === "in_progress").length,
      in_review: tasks.filter((t) => t.status === "in_review").length,
      done: tasks.filter((t) => t.status === "done").length,
    };
    return { total: tasks.length, open: open.length, overdue, byStatus };
  }, [tasks]);

  return (
    <div className="px-8 py-8 max-w-6xl">
      <h1 className="text-xl font-semibold tracking-tight mb-1">Dashboard</h1>
      <p className="text-sm text-ink-dim mb-8">An overview of your projects and tasks.</p>

      <InvitationsCard onChange={load} />

      {loading ? (
        <div className="text-sm text-ink-dim">Loading…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            <StatCard label="Projects" value={projects.length} />
            <StatCard label="Open tasks" value={stats.open} />
            <StatCard label="Overdue" value={stats.overdue} tone={stats.overdue ? "danger" : "default"} />
            <StatCard label="Total tasks" value={stats.total} />
          </div>

          <section className="mb-10">
            <h2 className="text-sm font-medium text-ink-dim mb-3">By status</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(Object.keys(stats.byStatus) as Array<keyof typeof stats.byStatus>).map((s) => (
                <div key={s} className="card p-4">
                  <div className="text-xs text-ink-dim">{STATUS_LABEL[s]}</div>
                  <div className="text-2xl font-semibold mt-1">{stats.byStatus[s]}</div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-medium text-ink-dim">Your projects</h2>
              <Link href="/projects" className="text-sm text-accent hover:text-accent-hover">
                View all →
              </Link>
            </div>
            {projects.length === 0 ? (
              <div className="card p-6 text-sm text-ink-dim">
                No projects yet. <Link href="/projects" className="text-accent">Create one</Link>.
              </div>
            ) : (
              <ul className="space-y-2">
                {projects.slice(0, 5).map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/projects/${p.id}`}
                      className="card flex items-center justify-between px-4 py-3 hover:border-accent transition-colors"
                    >
                      <div>
                        <div className="text-sm font-medium">{p.name}</div>
                        {p.description && (
                          <div className="text-xs text-ink-mute mt-0.5 line-clamp-1">
                            {p.description}
                          </div>
                        )}
                      </div>
                      <span className="text-xs text-ink-mute uppercase tracking-wide">
                        {p.role}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number;
  tone?: "default" | "danger";
}) {
  return (
    <div className="card p-4">
      <div className="text-xs text-ink-dim">{label}</div>
      <div
        className={
          "text-3xl font-semibold mt-1 " +
          (tone === "danger" && value > 0 ? "text-priority-urgent" : "")
        }
      >
        {value}
      </div>
    </div>
  );
}
