import React from "react";
import { useEffect, useState } from "react";
import { notificationsStreamUrl } from "../api/userApi";
import { useAuth } from "../context/AuthContext";

export default function Notifications() {
  const { token } = useAuth();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!token) return undefined;

    const source = new EventSource(notificationsStreamUrl(token));

    source.addEventListener("notification", (event) => {
      try {
        const data = JSON.parse(event.data);
        setItems((prev) => [data, ...prev].slice(0, 5));
      } catch {
        // Ignore malformed notification payloads.
      }
    });

    return () => source.close();
  }, [token]);

  if (!items.length) return null;

  return (
    <div className="notifications-stack">
      {items.map((item, index) => (
        <div key={`${item.messageId || index}-${index}`} className="notification-item">
          {item.content || "You have a new notification."}
        </div>
      ))}
    </div>
  );
}
