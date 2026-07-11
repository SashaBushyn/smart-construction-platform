import { Outlet, Link } from "react-router-dom";

export function Layout() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="brand">
          🏗️ Smart Construction
        </Link>
        <nav className="app-nav">
          <Link to="/projects">Проєкти</Link>
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
