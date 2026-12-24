import { useEffect, useRef, useState } from "react";
import { Bell, MessageCircle, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useChatUnread } from "../contexts/ChatUnreadContext";
import { API_BASE } from "../config/api";
import "./ChatNotifications.css";
import { ReminderFeed } from "./ChatReminder";

function notificationsEnabled() {
  try {
    return (
      JSON.parse(localStorage.getItem("safety-chat-settings") || "{}")
        .notifications !== false
    );
  } catch {
    return true;
  }
}
function NotificationFeed() {
  const navigate = useNavigate();
  const { updateUnread } = useChatUnread();
  const [toasts, setToasts] = useState([]);
  const [permission, setPermission] = useState(() =>
    "Notification" in window ? Notification.permission : "unsupported",
  );
  const openRef = useRef(null);
  const systemNotices = useRef(new Set());
  const timers = useRef(new Map());
  function dismiss(id) {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((old) => old.filter((item) => item.id !== id));
  }
  function openMessage(item) {
    dismiss(item.id);
    navigate(
      "/communication?dm=" +
        encodeURIComponent(item.senderId) +
        "&notice=" +
        encodeURIComponent(item.id),
    );
  }
  openRef.current = openMessage;
  async function allowDesktop() {
    try {
      setPermission(await Notification.requestPermission());
    } catch {
      setPermission("unsupported");
    }
  }
  useEffect(() => {
    const ctrl = new AbortController();
    let timer,
      initialized = false;
    let seen = new Set();
    async function poll() {
      try {
        const response = await fetch(API_BASE + "/communication/inbox", {
          signal: ctrl.signal,
          credentials: "include",
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (response.status === 401 || response.status === 403) {
          initialized = false;
          seen.clear();
          updateUnread([]);
          setToasts([]);
          return;
        }
        if (!response.ok) return;
        const result = await response.json();
        if (
          ctrl.signal.aborted ||
          !result.success ||
          !Array.isArray(result.data)
        )
          return;
        updateUnread(result.unread || []);
        const items = result.data;
        const incoming = initialized
          ? items.filter((item) => !seen.has(item.id))
          : [];
        for (const item of items) seen.add(item.id);
        if (seen.size > 1000) seen = new Set([...seen].slice(-500));
        initialized = true;
        if (!notificationsEnabled() || !incoming.length) return;
        const recent = incoming.slice(-4);
        setToasts((old) =>
          [
            ...old.filter(
              (item) => !recent.some((next) => next.id === item.id),
            ),
            ...recent,
          ].slice(-4),
        );
        for (const item of recent) {
          const timeout = setTimeout(() => {
            timers.current.delete(item.id);
            setToasts((old) => old.filter((next) => next.id !== item.id));
          }, 12000);
          timers.current.set(item.id, timeout);
          if (
            document.hidden &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            try {
              const notification = new Notification("Safety Chat", {
                body: "New message from " + item.senderName,
                tag: "safety-chat-" + item.id,
              });
              systemNotices.current.add(notification);
              notification.onclick = () => {
                window.focus();
                openRef.current?.(item);
                notification.close();
              };
              notification.onclose = () =>
                systemNotices.current.delete(notification);
            } catch {
              /* In-app notification remains available. */
            }
          }
        }
      } catch {
        /* Polling retries after temporary API/network errors. */
      } finally {
        if (!ctrl.signal.aborted) timer = setTimeout(poll, 4000);
      }
    }
    poll();
    return () => {
      ctrl.abort();
      clearTimeout(timer);
      for (const timeout of timers.current.values()) clearTimeout(timeout);
      timers.current.clear();
      for (const notice of systemNotices.current) notice.close();
      systemNotices.current.clear();
    };
  }, [updateUnread]);
  if (!toasts.length) return null;
  return (
    <aside
      className="chat-notices"
      aria-label="Incoming messages"
      aria-live="polite"
    >
      {toasts.map((item) => (
        <article className="chat-notice" key={item.id}>
          <button
            type="button"
            className="chat-notice-body"
            onClick={() => openMessage(item)}
          >
            <span className="chat-notice-avatar">
              <MessageCircle size={20} />
            </span>
            <span className="chat-notice-copy">
              <small>Safety Chat · New message</small>
              <strong>{item.senderName}</strong>
              <span>{item.preview}</span>
              <small>Open conversation</small>
            </span>
          </button>
          <button
            type="button"
            className="chat-notice-close"
            aria-label="Dismiss notification"
            onClick={() => dismiss(item.id)}
          >
            <X size={16} />
          </button>
        </article>
      ))}
      {permission === "default" && (
        <button
          type="button"
          className="chat-desktop-optin"
          onClick={allowDesktop}
        >
          <Bell size={15} /> Enable desktop notifications
        </button>
      )}
    </aside>
  );
}
export default function ChatNotifications() {
    const {
        user,
        isAuthenticated,
        hasApplicationPermission
    } = useAuth();

    return isAuthenticated &&
        user?.id != null &&
        hasApplicationPermission(
            "communication",
            "communication.view"
        )
        ? <><NotificationFeed key={String(user.id)} /><ReminderFeed key={"reminder-"+user.id}/></>
        : null;
}
