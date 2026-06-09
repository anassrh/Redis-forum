import React from "react";
import { useEffect, useState } from "react";
import { onlineUsersApi } from "../api/userApi";
import { useAuth } from "../context/AuthContext";

export default function OnlineUsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const data = await onlineUsersApi(token);
        setUsers(data);
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, [token]);

  return (
    <div className="page">
      <h2>Online users</h2>
      {error && <p className="error-text">{error}</p>}
      <ul className="list-reset">
        {users.map((user) => (
          <li className="card" key={user.id}>
            <strong>{user.username}</strong>
            <p className="muted-text">Last activity: {new Date(Number(user.lastActivity)).toLocaleTimeString()}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
