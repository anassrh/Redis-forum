import React from "react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { categoryThreadsApi } from "../api/categoryApi";
import { deleteThreadApi } from "../api/threadApi";
import { useAuth } from "../context/AuthContext";

export default function CategoryPage() {
  const { id } = useParams();
  const { token, refreshNotificationsStream } = useAuth();
  const [threads, setThreads] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const data = await categoryThreadsApi(token, id);
        setThreads(data);
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, [id, token]);

  const removeThread = async (threadId) => {
    const accepted = window.confirm("Supprimer ce fil de discussion ?");
    if (!accepted) return;
    try {
      await deleteThreadApi(token, threadId);
      setThreads((prev) => prev.filter((thread) => thread.id !== threadId));
      refreshNotificationsStream();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page">
      <h2>Category threads</h2>
      {error && <p className="error-text">{error}</p>}
      {!error && threads.length === 0 && (
        <p className="muted-text">No threads in this category yet.</p>
      )}
      <ul className="list-reset">
        {threads.map((thread) => (
          <li className="card" key={thread.id}>
            <div className="row-actions">
              <Link className="link-accent" to={`/threads/${thread.id}`}>{thread.title}</Link>
              <button className="btn btn-danger" onClick={() => removeThread(thread.id)}>
                Delete thread
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
