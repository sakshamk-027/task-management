"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import type { Project } from "@/lib/types";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  async function refresh() {
    setProjects(await api.projects.list());
  }

  useEffect(() => {
    (async () => {
      await refresh();
      setLoading(false);
    })();
  }, []);

  return (
    <div className="px-8 py-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Projects</h1>
          <p className="text-sm text-ink-dim mt-1">All projects you&apos;re a member of.</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          New project
        </button>
      </div>

      {loading ? (
        <div className="text-sm text-ink-dim">Loading…</div>
      ) : projects.length === 0 ? (
        <div className="card p-10 text-center">
          <h2 className="text-lg font-medium">No projects yet</h2>
          <p className="text-sm text-ink-dim mt-1 mb-4">
            Create your first project to start tracking work.
          </p>
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            Create project
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {projects.map((p) => (
            <li key={p.id}>
              <Link
                href={`/projects/${p.id}`}
                className="card block p-4 hover:border-accent transition-colors h-full"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{p.name}</div>
                    {p.description && (
                      <div className="text-xs text-ink-mute mt-1 line-clamp-2">
                        {p.description}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] uppercase tracking-wide text-ink-mute border border-line rounded px-1.5 py-0.5">
                    {p.role}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {showCreate && (
        <CreateProjectModal
          onClose={() => setShowCreate(false)}
          onCreated={async () => {
            setShowCreate(false);
            await refresh();
          }}
        />
      )}
    </div>
  );
}

function CreateProjectModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.projects.create({
        name: name.trim(),
        description: description.trim() || null,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="card w-full max-w-md p-6 space-y-4"
      >
        <div>
          <h2 className="text-lg font-medium">New project</h2>
          <p className="text-xs text-ink-dim mt-1">You&apos;ll be the admin.</p>
        </div>
        <div className="space-y-1.5">
          <label className="label" htmlFor="name">Name</label>
          <input
            id="name"
            required
            maxLength={120}
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </div>
        <div className="space-y-1.5">
          <label className="label" htmlFor="description">Description</label>
          <textarea
            id="description"
            rows={3}
            className="input resize-none"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        {error && <div className="text-sm text-priority-urgent">{error}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={submitting || !name.trim()} className="btn-primary">
            {submitting ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
