import React from "react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  deleteThreadApi,
  followThreadApi,
  getThreadFullApi,
  threadFollowStatusApi,
  unfollowThreadApi,
} from "../api/threadApi";
import { likeMessageApi, listMessagesApi, postMessageApi, unlikeMessageApi } from "../api/messageApi";
import { useAuth } from "../context/AuthContext";
import MessageItem from "../components/MessageItem";

export default function ThreadPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { token, refreshNotificationsStream } = useAuth();
  const [thread, setThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [isFollowed, setIsFollowed] = useState(false);

  const loadFullThread = async () => {
    try {
      const data = await getThreadFullApi(token, id);
      setThread(data.thread);
      setMessages(data.messages || []);
      setIsFollowed(Boolean(data.followedByCurrentUser));
    } catch (err) {
      setError(err.message);
    }
  };

  const loadMessages = async () => {
    try {
      const data = await listMessagesApi(token, id);
      setMessages(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadFollowStatus = async () => {
    try {
      const data = await threadFollowStatusApi(token, id);
      setIsFollowed(Boolean(data.following));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadFullThread();
  }, [id, token]);

  useEffect(() => {
    // eslint-disable-next-line no-console
    console.log("[THREADPAGE-TEST] current threadId", id);
    const handler = async (event) => {
      const payload = event.detail;
      // eslint-disable-next-line no-console
      console.log("[THREADPAGE-TEST] global event received", payload);
      if (!payload || payload.type !== "NEW_MESSAGE") return;
      // eslint-disable-next-line no-console
      console.log("[THREADPAGE-TEST] same thread ?", String(payload.threadId) === String(id));
      if (String(payload.threadId) !== String(id)) return;
      // eslint-disable-next-line no-console
      console.log("[THREADPAGE-TEST] reloading full thread");
      // eslint-disable-next-line no-console
      console.log("[THREADPAGE] NEW_MESSAGE for current thread, reloading full thread");
      await loadFullThread();
    };

    window.addEventListener("redisforum:new-notification", handler);
    return () => window.removeEventListener("redisforum:new-notification", handler);
  }, [id, token]);

  const sendMessage = async (event) => {
    event.preventDefault();
    try {
      await postMessageApi(token, id, { content });
      setContent("");
      await loadMessages();
      await loadFollowStatus();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleLike = async (message) => {
    try {
      const currentlyLiked = message.likedByCurrentUser ?? message.likedByMe;
      const result = currentlyLiked
        ? await unlikeMessageApi(token, message.id)
        : await likeMessageApi(token, message.id);
      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id
            ? {
                ...item,
                likedByMe: !currentlyLiked,
                likedByCurrentUser: !currentlyLiked,
                likes: result.count,
                likesCount: result.count,
              }
            : item
        )
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleThreadFollow = async () => {
    try {
      if (isFollowed) {
        await unfollowThreadApi(token, id);
      } else {
        await followThreadApi(token, id);
      }
      setIsFollowed((prev) => !prev);
      // eslint-disable-next-line no-console
      console.log("[SSE-FRONT-TEST] refreshNotificationsStream after thread follow/unfollow");
      refreshNotificationsStream();
    } catch (err) {
      setError(err.message);
    }
  };

  const removeThread = async () => {
    const accepted = window.confirm("Supprimer ce fil de discussion ?");
    if (!accepted) return;
    try {
      await deleteThreadApi(token, id);
      refreshNotificationsStream();
      if (thread?.categoryId) {
        navigate(`/categories/${thread.categoryId}`);
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page">
      {thread && (
        <div className="card thread-header">
          <h2>{thread.title}</h2>
          <p className="muted-text">{thread.content}</p>
          <div className="row-actions">
            <span className="badge">{thread.views || 0} views</span>
            <button className="btn btn-secondary" onClick={toggleThreadFollow}>
              {isFollowed ? "Unfollow thread" : "Follow thread"}
            </button>
            <button className="btn btn-danger" onClick={removeThread}>
              Delete thread
            </button>
          </div>
        </div>
      )}
      {error && <p className="error-text">{error}</p>}

      <form className="card form-stack" onSubmit={sendMessage}>
        <input
          className="input"
          placeholder="Write your reply"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <button className="btn" type="submit">Post message</button>
      </form>

      <h3>Messages</h3>
      <ul className="list-reset">
        {messages.map((message) => (
          <MessageItem key={message.id} message={message} onToggleLike={toggleLike} />
        ))}
      </ul>
    </div>
  );
}
