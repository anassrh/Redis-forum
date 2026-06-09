import React from "react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  createCategoryApi,
  deleteCategoryApi,
  followCategoryApi,
  listCategoriesApi,
  unfollowCategoryApi,
} from "../api/categoryApi";
import { getRecentThreadsApi } from "../api/threadApi";
import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const { token, refreshNotificationsStream } = useAuth();
  const [categories, setCategories] = useState([]);
  const [recentThreads, setRecentThreads] = useState([]);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const loadCategories = async () => {
    try {
      setError("");
      const data = await listCategoriesApi(token);
      setCategories(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadRecentThreads = async () => {
    try {
      const data = await getRecentThreadsApi(token);
      setRecentThreads(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadCategories();
    loadRecentThreads();
  }, [token]);

  const createCategory = async (event) => {
    event.preventDefault();
    try {
      await createCategoryApi(token, { name, description });
      setName("");
      setDescription("");
      await loadCategories();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleFollow = async (category) => {
    try {
      if (category.isFollowed) {
        await unfollowCategoryApi(token, category.id);
      } else {
        await followCategoryApi(token, category.id);
      }
      await loadCategories();
      // eslint-disable-next-line no-console
      console.log("[SSE-FRONT-TEST] refreshNotificationsStream after category follow/unfollow");
      refreshNotificationsStream();
    } catch (err) {
      setError(err.message);
    }
  };

  const removeCategory = async (categoryId) => {
    const accepted = window.confirm("Supprimer cette catégorie ?");
    if (!accepted) return;
    try {
      await deleteCategoryApi(token, categoryId);
      setCategories((prev) => prev.filter((category) => category.id !== categoryId));
      await loadRecentThreads();
      refreshNotificationsStream();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page">
      <h2>Categories</h2>
      {error && <p className="error-text">{error}</p>}
      <form className="card form-inline" onSubmit={createCategory}>
        <input
          className="input"
          placeholder="New category name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="input"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button className="btn" type="submit">Create category</button>
      </form>

      <ul className="list-reset">
        {categories.map((category) => (
          <li className="card category-item" key={category.id}>
            <div>
              <strong>{category.name}</strong>
              <p className="muted-text">{category.description}</p>
            </div>
            <div className="row-actions">
              <button className="btn btn-secondary" onClick={() => toggleFollow(category)}>
                {category.isFollowed ? "Unfollow" : "Follow"}
              </button>
              <Link className="btn" to={`/categories/${category.id}`}>View threads</Link>
              <button className="btn btn-danger" onClick={() => removeCategory(category.id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="thread-section">
        <h3>Recent threads</h3>
        <ul className="list-reset">
          {recentThreads.map((thread) => (
            <li className="card" key={thread.id}>
              <Link className="link-accent" to={`/threads/${thread.id}`}>{thread.title}</Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
