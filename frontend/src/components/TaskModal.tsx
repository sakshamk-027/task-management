"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type {
  Member,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/lib/types";
import { PRIORITY_LABEL, STATUS_LABEL, TASK_STATUSES } from "@/lib/types";

interface Props {
  projectId: string;
  members: Member[];
  isAdmin: boolean;
  currentUserId: string;
  initial?: Task;
  defaultStatus?: TaskStatus;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

const PRIORITIES: TaskPriority[] = ["low", "medium", "high", "urgent"];

export function TaskModal({
  projectId,
  members,
  isAdmin,
  currentUserId,
  initial,
  defaultStatus,
  onClose,
  onSaved,
}: Props) {
  const editing = !!initial;
  const isAssignee = initial?.assignee?.id === currentUserId;
  const canEditAll = isAdmin;
  const canEditStatus = isAdmin || isAssignee;
  const readOnly = editing && !canEditAll && !canEditStatus;

  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(initial?.status ?? defaultStatus ?? "todo");
  const [priority, setPriority] = useState<TaskPriority>(initial?.priority ?? "medium");
  const [assigneeId, setAssigneeId] = useState<string>(initial?.assignee?.id ?? "");
  const [dueDate, setDueDate] = useState<string>(initial?.due_date ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (editing) {
        if (canEditAll) {
          await api.tasks.update(initial!.id, {
            title: title.trim(),
            description: description.trim() || null,
            status,
            priority,
            assignee_id: assigneeId || null,
            due_date: dueDate || null,
          });
        } else if (canEditStatus && status !== initial!.status) {
          await api.tasks.update(initial!.id, { status });
        }
      } else {
        await api.tasks.create(projectId, {
          title: title.trim(),
          description: description.trim() || null,
          status,
          priority,
          assignee_id: assigneeId || null,
          due_date: dueDate || null,
        });
      }
      await onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!editing || !canEditAll) return;
    if (!confirm("Delete this task? This cannot be undone.")) return;
    setDeleting(true);
    try {
      await api.tasks.delete(initial!.id);
      await onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="card w-full max-w-lg p-6 space-y-4 my-12"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium">
              {editing ? "Task" : "New task"}
            </h2>
            {editing && !canEditAll && (
              <p className="text-xs text-ink-mute mt-1">
                {canEditStatus
                  ? "You can update the status of tasks assigned to you."
                  : "Read-only — only admins or the assignee can edit."}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} className="btn-ghost px-2">
            ✕
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="label" htmlFor="t-title">Title</label>
          <input
            id="t-title"
            required
            maxLength={200}
            disabled={readOnly || (editing && !canEditAll)}
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus={!editing}
          />
        </div>

        <div className="space-y-1.5">
          <label className="label" htmlFor="t-desc">Description</label>
          <textarea
            id="t-desc"
            rows={3}
            disabled={readOnly || (editing && !canEditAll)}
            className="input resize-none"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="label" htmlFor="t-status">Status</label>
            <select
              id="t-status"
              disabled={editing && !canEditStatus}
              className="input"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_LABEL[s]}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="label" htmlFor="t-priority">Priority</label>
            <select
              id="t-priority"
              disabled={editing && !canEditAll}
              className="input"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="label" htmlFor="t-assignee">Assignee</label>
            <select
              id="t-assignee"
              disabled={editing && !canEditAll}
              className="input"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.user.id} value={m.user.id}>
                  {m.user.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="label" htmlFor="t-due">Due date</label>
            <input
              id="t-due"
              type="date"
              disabled={editing && !canEditAll}
              className="input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>

        {error && <div className="text-sm text-priority-urgent">{error}</div>}

        <div className="flex items-center justify-between pt-2">
          {editing && canEditAll ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting || submitting}
              className="btn-ghost text-priority-urgent hover:bg-priority-urgent/10"
            >
              {deleting ? "Deleting…" : "Delete"}
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            {(canEditAll || canEditStatus || !editing) && (
              <button
                type="submit"
                disabled={submitting || !title.trim()}
                className="btn-primary"
              >
                {submitting ? "Saving…" : editing ? "Save" : "Create task"}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
