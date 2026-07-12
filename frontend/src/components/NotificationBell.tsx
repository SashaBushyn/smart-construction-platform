import { useState } from "react";
import { useNotifications } from "../api/useNotifications";
import type { NotificationItem } from "../api/notifications";

// Формує людиночитний рядок з payload події зміни статусу задачі.
function describe(n: NotificationItem): string {
  try {
    const p = JSON.parse(n.payload ?? "{}");
    if (p.taskId != null && p.newStatus) {
      return `Task #${p.taskId}: ${p.oldStatus} → ${p.newStatus}`;
    }
  } catch {
    // ignore, fall through to type
  }
  return n.type;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { data } = useNotifications(true);
  const notifications = data ?? [];
  const count = notifications.length;

  return (
    <div className="bell">
      <button
        type="button"
        className="bell-button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
      >
        🔔
        {count > 0 && <span className="bell-badge">{count > 99 ? "99+" : count}</span>}
      </button>
      {open && (
        <div className="bell-dropdown">
          <div className="bell-dropdown-header">Notifications</div>
          {notifications.length === 0 && <p className="muted bell-empty">No notifications</p>}
          {notifications.slice(0, 20).map((n) => (
            <div key={n.id} className="bell-item">
              <div className="bell-item-text">{describe(n)}</div>
              <div className="bell-item-time muted">
                {new Date(n.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
