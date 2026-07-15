import { useEffect, useRef, useState } from "react";
import {
  useClearNotifications,
  useDismissNotification,
  useMarkAllNotificationsRead,
  useNotifications,
} from "../api/useNotifications";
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
  const rootRef = useRef<HTMLDivElement>(null);
  const { data, isLoading, isError } = useNotifications(true);
  const markAllRead = useMarkAllNotificationsRead();
  const dismiss = useDismissNotification();
  const clear = useClearNotifications();
  const notifications = data ?? [];
  const unreadCount = notifications.filter((notification) => notification.readAt == null).length;

  useEffect(() => {
    if (!open) return;

    function closeOnOutsideClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function toggle() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && unreadCount > 0) markAllRead.mutate();
  }

  return (
    <div className="bell" ref={rootRef}>
      <button
        type="button"
        className="bell-button"
        onClick={toggle}
        aria-label="Notifications"
        aria-expanded={open}
        aria-controls="notification-dropdown"
      >
        🔔
        {unreadCount > 0 && (
          <span className="bell-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
        )}
      </button>
      {open && (
        <div className="bell-dropdown" id="notification-dropdown">
          <div className="bell-dropdown-header">
            <span>Notifications</span>
            {notifications.length > 0 && (
              <button
                type="button"
                className="bell-clear"
                onClick={() => clear.mutate()}
                disabled={clear.isPending}
              >
                Clear all
              </button>
            )}
          </div>
          {isLoading && <p className="muted bell-empty">Loading notifications…</p>}
          {isError && <p className="form-error bell-empty">Failed to load notifications.</p>}
          {!isLoading && !isError && notifications.length === 0 && (
            <p className="muted bell-empty">No notifications</p>
          )}
          {notifications.map((n) => (
            <div key={n.id} className="bell-item">
              <div>
                <div className="bell-item-text">{describe(n)}</div>
                <div className="bell-item-time muted">
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
              <button
                type="button"
                className="bell-item-dismiss"
                onClick={() => dismiss.mutate(n.id)}
                disabled={dismiss.isPending}
                aria-label="Dismiss notification"
                title="Dismiss"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
