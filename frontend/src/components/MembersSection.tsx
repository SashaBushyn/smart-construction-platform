import { useState } from "react";
import {
  useProjectMembers,
  useAvailableWorkers,
  useAddMember,
  useRemoveMember,
} from "../api/useMembers";
import { useWorkerUsers } from "../api/useUsers";
import { getApiErrorMessage } from "../lib/errors";

export function MembersSection({
  projectId,
  canManage,
}: {
  projectId: number;
  canManage: boolean;
}) {
  const membersQuery = useProjectMembers(projectId);
  const availableWorkersQuery = useAvailableWorkers(projectId, canManage);
  const members = membersQuery.data ?? [];
  const availableWorkerIds = (availableWorkersQuery.data ?? []).map((worker) => worker.userId);
  const workerIds = [...members.map((member) => member.userId), ...availableWorkerIds];
  const usersQuery = useWorkerUsers(workerIds);
  const addMember = useAddMember(projectId);
  const removeMember = useRemoveMember(projectId);

  const [selected, setSelected] = useState("");
  const [error, setError] = useState<string | null>(null);

  const users = usersQuery.data ?? [];

  const userById = (id: number) => users.find((u) => u.id === id);
  const memberIds = new Set(members.map((m) => m.userId));
  // Кандидати на додавання - активні WORKER, яких ще нема в учасниках.
  const candidates = users.filter((u) => !memberIds.has(u.id));

  async function handleAdd() {
    setError(null);
    if (!selected) return;
    try {
      await addMember.mutateAsync(Number(selected));
      setSelected("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to add member"));
    }
  }

  return (
    <section className="card">
      {membersQuery.isLoading && <p className="muted">Loading team…</p>}
      {!membersQuery.isLoading && members.length === 0 && (
        <p className="muted">No members yet.</p>
      )}

      {members.length > 0 && (
        <ul className="member-list">
          {members.map((m) => {
            const u = userById(m.userId);
            return (
              <li key={m.id} className="member-item">
                <span className="member-avatar">
                  {(u?.fullName ?? "?")
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() ?? "")
                    .join("")}
                </span>
                <span className="member-name">{u?.fullName ?? `#${m.userId}`}</span>
                {u && <span className="member-role muted">{u.role}</span>}
                {canManage && (
                  <button
                    type="button"
                    className="link-button danger member-remove"
                    onClick={() => removeMember.mutate(m.userId)}
                  >
                    Remove
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {canManage && (
        <div className="member-add">
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className="inline-select">
            <option value="">Select a worker…</option>
            {candidates.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName}
              </option>
            ))}
          </select>
          <button type="button" onClick={handleAdd} disabled={!selected || addMember.isPending}>
            {addMember.isPending ? "Adding…" : "Add member"}
          </button>
          {error && <span className="form-error">{error}</span>}
        </div>
      )}
    </section>
  );
}
