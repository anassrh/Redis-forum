import React from "react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getPopularThreadsApi } from "../api/threadApi";
import { useAuth } from "../context/AuthContext";

export default function PopularThreadsPage() {
  const { token } = useAuth();
  const [threads, setThreads] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const data = await getPopularThreadsApi(token);
        setThreads(data);
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, []);

  return (
    <div className="page">
      <h2>Popular threads (top 10)</h2>
      {error && <p className="error-text">{error}</p>}
      <ol className="list-reset">
        {threads.map((thread) => (
          <li className="card popular-item" key={thread.id}>
            <Link className="link-accent" to={`/threads/${thread.id}`}>{thread.title}</Link>
            <span className="badge">{thread.views} views</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
