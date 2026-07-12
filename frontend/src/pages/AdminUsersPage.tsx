import { useUsers, useAssignRole } from "../api/useUsers";
import type { Role } from "../api/auth";

const ASSIGNABLE_ROLES: Role[] = ["ADMIN", "HEAD_MANAGER", "MANAGER", "WORKER", "CUSTOMER"];

export function AdminUsersPage() {
  const { data, isLoading, isError } = useUsers();
  const assignRole = useAssignRole();
  const users = data ?? [];

  return (
    <div className="page">
      <h1>Users</h1>
      <p className="muted">Assign roles to users. Changes take effect on the user's next login.</p>

      {isLoading && <p className="muted">Loading users…</p>}
      {isError && <p className="form-error">Failed to load users.</p>}
      {users.length > 0 && (
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.fullName}</td>
                <td>{u.email}</td>
                <td>
                  <select
                    value={u.role}
                    disabled={assignRole.isPending}
                    onChange={(e) =>
                      assignRole.mutate({ id: u.id, role: e.target.value as Role })
                    }
                    className="inline-select"
                  >
                    {ASSIGNABLE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
