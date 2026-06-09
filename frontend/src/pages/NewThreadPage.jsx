import React from "react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listCategoriesApi } from "../api/categoryApi";
import { createThreadApi } from "../api/threadApi";
import { useAuth } from "../context/AuthContext";

export default function NewThreadPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const data = await listCategoriesApi(token);
        setCategories(data);
        if (data[0]?.id) setCategoryId(data[0].id);
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, [token]);

  const submit = async (event) => {
    event.preventDefault();
    try {
      const created = await createThreadApi(token, { title, categoryId, content });
      navigate(`/threads/${created.id}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page">
      <h2>Create thread</h2>
      {error && <p className="error-text">{error}</p>}
      <form className="card form-stack" onSubmit={submit}>
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
        <select className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
        <textarea
          className="input"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="First message"
          rows={4}
        />
        <button className="btn" type="submit">Create</button>
      </form>
    </div>
  );
}
