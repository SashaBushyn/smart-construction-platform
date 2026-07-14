import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { acceptInvitation } from "../api/invitations";
import { useInvitation } from "../api/useInvitations";
import { useAuth } from "../auth/AuthContext";
import { getApiErrorMessage } from "../lib/errors";

export function InvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const invitationQuery = useInvitation(token);
  const { user, registerFromInvitation, logout } = useAuth();

  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const invitation = invitationQuery.data;
  const emailMatches = Boolean(
    user && invitation && user.email.toLowerCase() === invitation.email.toLowerCase(),
  );

  async function finishAcceptance() {
    if (!token || !invitation) return;
    await acceptInvitation(token);
    navigate(invitation.projectId ? `/projects/${invitation.projectId}` : "/dashboard", {
      replace: true,
    });
  }

  async function handleRegister(event: FormEvent) {
    event.preventDefault();
    if (!token || !invitation) return;
    setError(null);
    setSubmitting(true);
    try {
      await registerFromInvitation({
        email: invitation.email,
        password,
        fullName,
        invitationToken: token,
      });
      await finishAcceptance();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not accept invitation"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAccept() {
    setError(null);
    setSubmitting(true);
    try {
      await finishAcceptance();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not accept invitation"));
    } finally {
      setSubmitting(false);
    }
  }

  if (invitationQuery.isLoading) {
    return <div className="auth-card"><p className="muted">Loading invitation…</p></div>;
  }

  if (invitationQuery.isError || !invitation || !token) {
    return (
      <div className="auth-card">
        <h1>Invitation unavailable</h1>
        <p className="form-error">This invitation is invalid, expired, or already used.</p>
      </div>
    );
  }

  return (
    <div className="auth-card invite-accept-card">
      <p className="onboarding-step">Project invitation</p>
      <h1>{invitation.projectName ?? invitation.companyName}</h1>
      {invitation.projectName && <p className="muted">{invitation.companyName}</p>}

      {!user && (
        <form onSubmit={handleRegister} className="form">
          <label>
            Email
            <input value={invitation.email} readOnly />
          </label>
          <label>
            Full name
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
              autoComplete="name"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" disabled={submitting}>
            {submitting ? "Joining…" : "Create account and join"}
          </button>
          <p className="muted invite-sign-in">
            Already have an account?{" "}
            <Link to="/login" state={{ from: `/invite/${token}` }}>Sign in</Link>
          </p>
        </form>
      )}

      {user && !emailMatches && (
        <div className="form">
          <p className="form-error">This invitation was sent to {invitation.email}.</p>
          <button type="button" className="button-secondary" onClick={logout}>
            Sign out
          </button>
        </div>
      )}

      {user && emailMatches && user.role !== "WORKER" && (
        <p className="form-error">This invitation requires a worker account.</p>
      )}

      {user && emailMatches && user.role === "WORKER" && (
        <div className="form">
          <p className="muted">Signed in as {user.fullName}</p>
          {error && <p className="form-error">{error}</p>}
          <button type="button" onClick={handleAccept} disabled={submitting}>
            {submitting ? "Joining…" : "Join project"}
          </button>
        </div>
      )}
    </div>
  );
}
