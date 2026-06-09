import React from "react";
import { useEffect, useState } from "react";
import { notificationsStreamUrl } from "../api/userApi";
import { useAuth } from "../context/AuthContext";

export default function NotificationToast() {
  const { token, user, notificationsVersion } = useAuth();
  const [items, setItems] = useState([]);

  const dismissNotification = (id) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, leaving: true } : item))
    );
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 250);
  };

  useEffect(() => {
    // eslint-disable-next-line no-console
    console.log("[SSE-FRONT-TEST] token", token ? "YES" : "NO");
    if (!token) return undefined;
    let source;
    let reconnectTimer;
    let stopped = false;

    const connect = () => {
      if (stopped) return;
      const url = notificationsStreamUrl(token);
      // eslint-disable-next-line no-console
      console.log("[SSE-FRONT-TEST] url", url);
      // eslint-disable-next-line no-console
      console.log("[SSE-FRONT] connecting ...", url);
      source = new EventSource(url);

      source.onopen = () => {
        // eslint-disable-next-line no-console
        console.log("[SSE-FRONT-TEST] open");
        // eslint-disable-next-line no-console
        console.log("[SSE-FRONT] open");
      };

      source.onmessage = (event) => {
        // eslint-disable-next-line no-console
        console.log("[SSE-FRONT-TEST] raw message", event.data);
        // eslint-disable-next-line no-console
        console.log("[SSE-FRONT] message received", event.data);
        try {
          const payload = JSON.parse(event.data);
          // eslint-disable-next-line no-console
          console.log("[SSE-FRONT-TEST] parsed payload", payload);
          if (payload.type === "SSE_CONNECTED") return;
          const authorNorm = String(payload.authorId ?? "").trim();
          const viewerNorm = String(user?.id ?? "").trim();
          if (authorNorm && viewerNorm && authorNorm === viewerNorm) {
            return;
          }
          const nextItem = {
            ...payload,
            id: `${payload.messageId || Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            leaving: false,
          };
          // eslint-disable-next-line no-console
          console.log("[SSE-FRONT-TEST] dispatch redisforum:new-notification");
          window.dispatchEvent(new CustomEvent("redisforum:new-notification", { detail: payload }));
          setItems((prev) => [nextItem, ...prev].slice(0, 4));

          // Keep toast visible for exactly 7s, then animate out quickly.
          setTimeout(() => dismissNotification(nextItem.id), 7000);
        } catch {
          // ignore malformed payloads
        }
      };

      source.onerror = () => {
        // eslint-disable-next-line no-console
        console.log("[SSE-FRONT] error");
        source.close();
        // eslint-disable-next-line no-console
        console.log("[SSE-FRONT] reconnecting");
        reconnectTimer = setTimeout(connect, 1500);
      };
    };

    connect();

    return () => {
      stopped = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (source) source.close();
    };
  }, [token, user?.id, notificationsVersion]);

  if (!items.length) return null;

  return (
    <div className="notifications-stack notifications-fixed">
      {items.map((item, index) => (
        <div
          className={`notification-item notification-card ${item.leaving ? "toast-leaving" : "toast-enter"}`}
          key={item.id || `${item.messageId || index}-${index}`}
        >
          <div className="notification-top">
            <div className="notification-title">🔔 Nouveau message</div>
            <button className="toast-close" onClick={() => dismissNotification(item.id)} aria-label="Fermer">
              ×
            </button>
          </div>
          <div className="notification-line">Dans : {item.threadTitle || item.threadId || "Thread"}</div>
          <div className="notification-line muted-text">
            Par : {item.authorName || item.authorEmail || "Utilisateur"}
          </div>
          <div className="notification-quote">
            "{item.contentPreview || item.messagePreview || "A new message was posted."}"
          </div>
        </div>
      ))}
    </div>
  );
}
