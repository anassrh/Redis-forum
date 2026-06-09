import React from "react";
import { useState } from "react";

export default function MessageItem({ message, onToggleLike }) {
  const liked = message.likedByCurrentUser ?? message.likedByMe;
  const likesCount = message.likesCount ?? message.likes ?? 0;
  const [isBusy, setIsBusy] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const handleToggle = async () => {
    if (isBusy) return;
    setIsBusy(true);
    setIsAnimating(true);
    try {
      await onToggleLike(message);
    } finally {
      setTimeout(() => setIsAnimating(false), 220);
      setIsBusy(false);
    }
  };

  return (
    <li className="card message-item">
      <p>{message.content}</p>
      <small className="muted-text">
        Author: {message.author} • {new Date(message.createdAt).toLocaleString()}
      </small>
      <div className="row-actions">
        <button
          className={`like-btn ${liked ? "like-active" : ""} ${isAnimating ? "like-bounce" : ""}`}
          onClick={handleToggle}
          disabled={isBusy}
        >
          <span className="like-icon" aria-hidden>
            {liked ? "❤️" : "👍"}
          </span>
          <span>{liked ? "Liked" : "Like"}</span>
        </button>
        <span className="badge">{likesCount} likes</span>
      </div>
    </li>
  );
}
