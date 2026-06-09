import React from "react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, error } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    const ok = await register(username, email, password);
    if (ok) navigate("/");
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
      <h2>Register</h2>
      <form className="form-stack" onSubmit={handleSubmit}>
        <input
          className="input"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          className="input"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="input"
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="btn" type="submit">Create account</button>
      </form>
      {error && <p className="error-text">{error}</p>}
      <p className="muted-text">
        Already registered? <Link className="link-accent" to="/login">Login</Link>
      </p>
      </div>
    </div>
  );
}
