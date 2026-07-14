import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ensureCurrentCompany, type CompanyType } from "../api/companies";
import { getApiErrorMessage } from "../lib/errors";

type OnboardingLocationState = {
  suggestedWorkspaceName?: string;
};

export function OnboardingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as OnboardingLocationState | null;

  const [type, setType] = useState<CompanyType>("SELF_EMPLOYED");
  const [name, setName] = useState(state?.suggestedWorkspaceName ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await ensureCurrentCompany({ name, type });
      navigate("/projects", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Workspace setup failed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-card onboarding-card">
      <p className="onboarding-step">Step 2 of 2</p>
      <h1>Set up your workspace</h1>
      <form onSubmit={handleSubmit} className="form">
        <fieldset className="account-type-fieldset">
          <legend>Business type</legend>
          <div className="account-type-options">
            <label className={`account-type-option${type === "SELF_EMPLOYED" ? " selected" : ""}`}>
              <input
                type="radio"
                name="companyType"
                value="SELF_EMPLOYED"
                checked={type === "SELF_EMPLOYED"}
                onChange={() => setType("SELF_EMPLOYED")}
              />
              <span>
                <strong>Self-employed</strong>
                <small>For an independent contractor</small>
              </span>
            </label>
            <label className={`account-type-option${type === "COMPANY" ? " selected" : ""}`}>
              <input
                type="radio"
                name="companyType"
                value="COMPANY"
                checked={type === "COMPANY"}
                onChange={() => setType("COMPANY")}
              />
              <span>
                <strong>Company</strong>
                <small>For a team with managers and workers</small>
              </span>
            </label>
          </div>
        </fieldset>
        <label>
          {type === "COMPANY" ? "Company name" : "Workspace name"}
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={200}
            autoFocus
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? "Setting up…" : "Create workspace"}
        </button>
      </form>
    </div>
  );
}
