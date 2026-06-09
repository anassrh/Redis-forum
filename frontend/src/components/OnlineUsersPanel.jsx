import React from "react";
import { useEffect, useState } from "react";
import { onlineUsersApi } from "../api/userApi";
import { useAuth } from "../context/AuthContext";

export default function OnlineUsersPanel() {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);

  useEffect(() => {
    let timer;

    async function load() {
      try {
        const data = await onlineUsersApi(token);
        setUsers(data);
      } catch {
        setUsers([]);
      }
    }

    if (token) {
      load();
      timer = setInterval(load, 15000);
    }

    return () => clearInterval(timer);
  }, [token]);

  return (
    <aside className="card online-panel">
      <h3 className="card-title">Online members ({users.length})</h3>
      <ul className="list-reset">
        {users.map((user) => (
          <li className="list-item" key={user.id}>{user.username}</li>
        ))}
      </ul>
    </aside>
  );
}
