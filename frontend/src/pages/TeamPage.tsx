import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthContext";
import { useProjects } from "../api/useProjects";
import {
  useCompanyTeam,
  useUpdateCompanyMember,
  useUpdateCompanyMemberStatus,
} from "../api/useTeam";
import type { CompanyTeamMember } from "../api/team";
import { useCreateCompanyInvitation } from "../api/useInvitations";
import { getApiErrorMessage } from "../lib/errors";
import { Modal } from "../components/Modal";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function TeamPage() {
  const { user } = useAuth();
  const teamQuery = useCompanyTeam();
  const projectsQuery = useProjects();
  const updateMember = useUpdateCompanyMember();
  const updateStatus = useUpdateCompanyMemberStatus();
  const createInvitation = useCreateCompanyInvitation();

  const [editing, setEditing] = useState<CompanyTeamMember | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const [statusTarget, setStatusTarget] = useState<CompanyTeamMember | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteProjectId, setInviteProjectId] = useState("");
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const team = teamQuery.data;
  const projects = projectsQuery.data?.content ?? [];

  function openEdit(member: CompanyTeamMember) {
    setEditing(member);
    setFullName(member.fullName);
    setEmail(member.email);
    setEditError(null);
  }

  async function handleEdit(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setEditError(null);
    try {
      await updateMember.mutateAsync({ userId: editing.userId, fullName, email });
      setEditing(null);
    } catch (err) {
      setEditError(getApiErrorMessage(err, "Failed to update team member"));
    }
  }

  async function handleStatusChange() {
    if (!statusTarget) return;
    setStatusError(null);
    const nextStatus = statusTarget.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    try {
      await updateStatus.mutateAsync({ userId: statusTarget.userId, status: nextStatus });
      setStatusTarget(null);
    } catch (err) {
      setStatusError(getApiErrorMessage(err, "Failed to update member status"));
    }
  }

  function closeInvite() {
    setInviteOpen(false);
    setInviteEmail("");
    setInviteProjectId("");
    setInviteLink(null);
    setInviteError(null);
    setCopied(false);
  }

  async function handleInvite(event: FormEvent) {
    event.preventDefault();
    setInviteError(null);
    try {
      const created = await createInvitation.mutateAsync({
        email: inviteEmail,
        projectId: inviteProjectId ? Number(inviteProjectId) : null,
      });
      setInviteLink(`${window.location.origin}/invite/${created.token}`);
    } catch (err) {
      setInviteError(getApiErrorMessage(err, "Failed to create invitation"));
    }
  }

  async function copyInviteLink() {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
    } catch {
      setInviteError("Could not copy the invitation link");
    }
  }

  if (teamQuery.isLoading) {
    return <div className="page"><p className="muted">Loading team…</p></div>;
  }

  if (teamQuery.isError || !team) {
    return <div className="page"><p className="form-error">Failed to load company team.</p></div>;
  }

  return (
    <div className="page team-page">
      <div className="page-header">
        <div>
          <h1>Team</h1>
          <p className="muted team-company-name">{team.companyName}</p>
        </div>
        <button type="button" className="button-primary" onClick={() => setInviteOpen(true)}>
          Invite worker
        </button>
      </div>

      <section className="team-license-band" aria-label="License usage">
        <div>
          <span className="team-metric-label">Active members</span>
          <strong>{team.activeSeats}</strong>
        </div>
        <div>
          <span className="team-metric-label">License limit</span>
          <strong>{team.seatLimit ?? "Unlimited"}</strong>
        </div>
        <div>
          <span className="team-metric-label">Licenses remaining</span>
          <strong>{team.remainingSeats ?? "Unlimited"}</strong>
        </div>
      </section>

      {team.members.length === 0 ? (
        <p className="muted">No team members.</p>
      ) : (
        <div className="team-table-wrap">
          <table className="data-table team-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Company role</th>
                <th>Status</th>
                <th>Joined</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {team.members.map((member) => (
                <tr key={member.userId} className={member.status === "DISABLED" ? "is-disabled" : ""}>
                  <td>
                    <div className="team-member-cell">
                      <span className="member-avatar">{initials(member.fullName)}</span>
                      <span>
                        <strong>{member.fullName}</strong>
                        <small>{member.email}</small>
                      </span>
                    </div>
                  </td>
                  <td>{member.companyRole}</td>
                  <td>
                    <span className={`team-status team-status-${member.status.toLowerCase()}`}>
                      {member.status === "ACTIVE" ? "Active" : "Blocked"}
                    </span>
                  </td>
                  <td>{new Date(member.joinedAt).toLocaleDateString()}</td>
                  <td>
                    <div className="team-row-actions">
                      <button type="button" className="button-secondary" onClick={() => openEdit(member)}>
                        Edit
                      </button>
                      {member.companyRole !== "OWNER" && member.userId !== user?.userId && (
                        <button
                          type="button"
                          className={member.status === "ACTIVE" ? "button-danger" : "button-secondary"}
                          onClick={() => {
                            setStatusError(null);
                            setStatusTarget(member);
                          }}
                        >
                          {member.status === "ACTIVE" ? "Block" : "Restore"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={editing != null} onClose={() => setEditing(null)} title="Edit team member">
        <form className="form" onSubmit={handleEdit}>
          <label>
            Full name
            <input value={fullName} onChange={(event) => setFullName(event.target.value)} required autoFocus />
          </label>
          <label>
            Email
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          {editError && <p className="form-error">{editError}</p>}
          <div className="form-actions">
            <button type="submit" disabled={updateMember.isPending}>
              {updateMember.isPending ? "Saving…" : "Save changes"}
            </button>
            <button type="button" className="button-secondary" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={statusTarget != null}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.status === "ACTIVE" ? "Block team member" : "Restore team member"}
      >
        <div className="form">
          <p>
            {statusTarget?.status === "ACTIVE"
              ? `Block ${statusTarget.fullName}?`
              : `Restore ${statusTarget?.fullName}?`}
          </p>
          {statusError && <p className="form-error">{statusError}</p>}
          <div className="form-actions">
            <button
              type="button"
              className={statusTarget?.status === "ACTIVE" ? "button-danger" : ""}
              onClick={handleStatusChange}
              disabled={updateStatus.isPending}
            >
              {updateStatus.isPending
                ? "Updating…"
                : statusTarget?.status === "ACTIVE"
                  ? "Block"
                  : "Restore"}
            </button>
            <button type="button" className="button-secondary" onClick={() => setStatusTarget(null)}>
              Cancel
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={inviteOpen} onClose={closeInvite} title="Invite worker">
        {!inviteLink ? (
          <form className="form" onSubmit={handleInvite}>
            <label>
              Email
              <input
                type="email"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                required
                autoFocus
              />
            </label>
            <label>
              Project
              <select value={inviteProjectId} onChange={(event) => setInviteProjectId(event.target.value)}>
                <option value="">Company only</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </label>
            {inviteError && <p className="form-error">{inviteError}</p>}
            <div className="form-actions">
              <button type="submit" disabled={createInvitation.isPending}>
                {createInvitation.isPending ? "Creating…" : "Create invitation"}
              </button>
              <button type="button" className="button-secondary" onClick={closeInvite}>Cancel</button>
            </div>
          </form>
        ) : (
          <div className="form">
            <label>
              Invitation link
              <input value={inviteLink} readOnly onFocus={(event) => event.currentTarget.select()} />
            </label>
            {inviteError && <p className="form-error">{inviteError}</p>}
            <div className="form-actions">
              <button type="button" onClick={copyInviteLink}>{copied ? "Copied" : "Copy link"}</button>
              <button type="button" className="button-secondary" onClick={closeInvite}>Done</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
