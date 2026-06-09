import React from "react";
import { useEffect, useState } from "react";
import { onlineUsersApi } from "../api/userApi";
import { useAuth } from "../context/AuthContext";

export default function OnlineBadge() {
  const { token } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    let timer;
    async function load() {
      try {
        const users = await onlineUsersApi(token);
        setCount(users.length);
      } catch {
        setCount(0);
      }
    }
    if (token) {
      load();
      timer = setInterval(load, 15000);
    }
    return () => clearInterval(timer);
  }, [token]);

  return <span className="badge">{count} online</span>;
}
