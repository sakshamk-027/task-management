"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { Invitation } from "@/lib/types";

export function InvitationsCard({ onChange }: { onChange?: () => void }) {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      setInvitations(await api.invitations.list());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load invitations");
    }
  }

  useEffect(() => {
    (async () => {
      await refresh();
      setLoading(false);
    })();
  }, []);

  async function accept(id: string) {
    setError(null);
    setBusy(id);
    try {
      await api.invitations.accept(id);
      setInvitations((prev) => prev.filter((i) => i.id !== id));
      onChange?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not accept invitation");
    } finally {
      setBusy(null);
    }
  }

  async function decline(id: string) {
    if (!confirm("Decline this invitation?")) return;
    setError(null);
    setBusy(id);
    try {
      await api.invitations.decline(id);
      setInvitations((prev) => prev.filter((i) => i.id !== id));
      onChange?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not decline invitation");
    } finally {
      setBusy(null);
    }
  }

  if (loading) return null;
  if (invitations.length === 0) return null;

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-medium text-ink">
          Pending invitations · {invitations.length}
        </h2>
      </div>
      {error && <div className="text-sm text-priority-urgent mb-2">{error}</div>}
      <ul className="space-y-2">
        {invitations.map((inv) => (
          <li
            key={inv.id}
            className="card flex items-center justify-between gap-4 px-4 py-3"
          >
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">
                {inv.project.name}
              </div>
              <div className="text-xs text-ink-mute mt-0.5 truncate">
                {inv.inviter.full_name} invited you as{" "}
                <span className="text-ink-dim">{inv.role}</span>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                onClick={() => decline(inv.id)}
                disabled={busy === inv.id}
                className="btn-ghost"
              >
                Decline
              </button>
              <button
                onClick={() => accept(inv.id)}
                disabled={busy === inv.id}
                className="btn-primary"
              >
                {busy === inv.id ? "Accepting…" : "Accept"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
