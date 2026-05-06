"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { api, ApiError } from "@/lib/api";
import { Avatar } from "@/components/Avatar";
import type { Member, ProjectInvitation, ProjectRole } from "@/lib/types";

export function MembersPanel({
  projectId,
  isAdmin,
  ownerId,
  currentUserId,
  onClose,
}: {
  projectId: string;
  isAdmin: boolean;
  ownerId: string;
  currentUserId: string;
  onClose: () => void;
}) {
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<ProjectInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ProjectRole>("member");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function refresh() {
    const [m, inv] = await Promise.all([
      api.projects.listMembers(projectId),
      isAdmin ? api.projects.listInvitations(projectId) : Promise.resolve([]),
    ]);
    setMembers(m);
    setInvitations(inv);
  }

  useEffect(() => {
    (async () => {
      try {
        await refresh();
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, isAdmin]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      await api.projects.invite(projectId, { email: email.trim(), role });
      setInfo(`Invitation sent to ${email.trim()}.`);
      setEmail("");
      setRole("member");
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  async function changeRole(userId: string, newRole: ProjectRole) {
    setError(null);
    try {
      await api.projects.updateMemberRole(projectId, userId, newRole);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    }
  }

  async function removeMember(userId: string) {
    if (!confirm("Remove this member from the project?")) return;
    setError(null);
    try {
      await api.projects.removeMember(projectId, userId);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    }
  }

  async function cancelInvitation(invitationId: string) {
    if (!confirm("Cancel this pending invitation?")) return;
    setError(null);
    try {
      await api.projects.cancelInvitation(projectId, invitationId);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-lg p-6 space-y-5 my-12"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-medium">Members</h2>
            <p className="text-xs text-ink-dim mt-1">
              {isAdmin
                ? "Send an invitation by email. They'll see it on their dashboard and choose to accept."
                : "People in this project."}
            </p>
          </div>
          <button onClick={onClose} className="btn-ghost px-2">
            ✕
          </button>
        </div>

        {isAdmin && (
          <form onSubmit={handleInvite} className="flex gap-2">
            <input
              type="email"
              required
              placeholder="user@example.com"
              className="input flex-1"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as ProjectRole)}
              className="input w-28"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? "Sending…" : "Send invitation"}
            </button>
          </form>
        )}

        {error && <div className="text-sm text-priority-urgent">{error}</div>}
        {info && <div className="text-sm text-status-done">{info}</div>}

        {loading ? (
          <div className="text-sm text-ink-dim">Loading…</div>
        ) : (
          <>
            {isAdmin && invitations.length > 0 && (
              <section>
                <h3 className="label mb-2">
                  Pending invitations · {invitations.length}
                </h3>
                <ul className="divide-y divide-line border border-line rounded-md">
                  {invitations.map((inv) => (
                    <li
                      key={inv.id}
                      className="flex items-center gap-3 px-3 py-2.5"
                    >
                      <Avatar
                        name={inv.invitee.full_name}
                        seed={inv.invitee.id}
                        size="md"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm truncate">
                          {inv.invitee.full_name}
                        </div>
                        <div className="text-xs text-ink-mute truncate">
                          {inv.invitee.email} · invited as {inv.role}
                        </div>
                      </div>
                      <span className="text-[10px] uppercase tracking-wide text-ink-mute border border-line rounded px-1.5 py-0.5">
                        pending
                      </span>
                      <button
                        onClick={() => cancelInvitation(inv.id)}
                        className="btn-ghost text-priority-urgent hover:bg-priority-urgent/10"
                        title="Cancel invitation"
                      >
                        Cancel
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section>
              <h3 className="label mb-2">Members · {members.length}</h3>
              <ul className="divide-y divide-line border border-line rounded-md">
                {members.map((m) => {
                  const isOwner = m.user.id === ownerId;
                  const isMe = m.user.id === currentUserId;
                  return (
                    <li
                      key={m.id}
                      className="flex items-center gap-3 px-3 py-2.5"
                    >
                      <Avatar
                        name={m.user.full_name}
                        seed={m.user.id}
                        size="md"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm truncate">
                          {m.user.full_name}
                          {isMe && <span className="text-ink-mute"> (you)</span>}
                          {isOwner && (
                            <span className="text-ink-mute"> · owner</span>
                          )}
                        </div>
                        <div className="text-xs text-ink-mute truncate">
                          {m.user.email}
                        </div>
                      </div>
                      {isAdmin && !isOwner ? (
                        <>
                          <select
                            value={m.role}
                            onChange={(e) =>
                              changeRole(m.user.id, e.target.value as ProjectRole)
                            }
                            className="input w-28 py-1"
                          >
                            <option value="member">Member</option>
                            <option value="admin">Admin</option>
                          </select>
                          <button
                            onClick={() => removeMember(m.user.id)}
                            className="btn-ghost text-priority-urgent hover:bg-priority-urgent/10"
                            title="Remove"
                          >
                            Remove
                          </button>
                        </>
                      ) : (
                        <span
                          className={clsx(
                            "text-[10px] uppercase tracking-wide border border-line rounded px-1.5 py-0.5",
                            m.role === "admin" ? "text-accent" : "text-ink-mute",
                          )}
                        >
                          {m.role}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
