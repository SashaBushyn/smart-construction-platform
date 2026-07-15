import { Outlet, Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { NotificationBell } from "./NotificationBell";
import { ThemeSwitcher } from "./ThemeSwitcher";

// Ініціали для аватара
function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `sidebar-link${isActive ? " active" : ""}`;

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  // Неавтентифікований користувач (login/register) - без сайдбара
  if (!user) {
    return (
      <div className="auth-shell">
        <header className="auth-header">
          <Link to="/" className="brand auth-brand">
            🏗️ Smart Construction
          </Link>
          <div className="auth-header-actions">
            <ThemeSwitcher />
            <nav className="auth-nav">
              <Link to="/login" className="button-secondary">
                Sign in
              </Link>
              <Link to="/register" className="button-primary">
                Create account
              </Link>
            </nav>
          </div>
        </header>
        <main className="auth-main">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand sidebar-brand">
          🏗️ <span>Smart Construction</span>
        </Link>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={navLinkClass}>
            <span className="sidebar-icon">🏠</span> Dashboard
          </NavLink>
          <NavLink to="/projects" className={navLinkClass}>
            <span className="sidebar-icon">📁</span> Projects
          </NavLink>
          <NavLink to="/calendar" className={navLinkClass}>
            <span className="sidebar-icon">📅</span> Calendar
          </NavLink>
          {user.role !== "WORKER" && user.role !== "CUSTOMER" && (
            <NavLink to="/team" className={navLinkClass}>
              <span className="sidebar-icon">👥</span> Team
            </NavLink>
          )}
          {user.role === "ADMIN" && (
            <NavLink to="/admin/users" className={navLinkClass}>
              <span className="sidebar-icon">🛡️</span> Admin
            </NavLink>
          )}
        </nav>

        <div className="sidebar-footer">
          <ThemeSwitcher />
          <NotificationBell />
          <div className="sidebar-user">
            <div className="sidebar-avatar">{initialsOf(user.fullName)}</div>
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">{user.fullName}</div>
              <div className="sidebar-user-role muted">{user.role}</div>
            </div>
          </div>
          <button type="button" className="link-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </aside>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
