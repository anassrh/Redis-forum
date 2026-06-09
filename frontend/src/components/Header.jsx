import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import OnlineBadge from "./OnlineBadge";

export default function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="topbar">
      <nav className="topbar-nav">
        <Link className="nav-link" to="/">Home</Link>
        <Link className="nav-link" to="/threads/popular">Popular</Link>
        <Link className="nav-link" to="/threads/new">New thread</Link>
        <Link className="nav-link" to="/users/online">Online</Link>
      </nav>
      <div className="topbar-user">
        <span title="Notifications">🔔</span>
        <OnlineBadge />
        <span className="muted-text">{user ? `Logged in as ${user.username}` : "Not logged in"}</span>
        {user && <button className="btn btn-secondary" onClick={logout}>Logout</button>}
      </div>
    </header>
  );
}
