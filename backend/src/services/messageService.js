import { v4 as uuidv4 } from "uuid";
import redis from "../config/redis.js";

const EXTERNAL_REDIS_INSIGHT_AUTHOR_ID = "redisinsight";

export async function ingestExternalRedisInsightMessage({ threadId, authorName, content }) {
  const normalizedThreadId = String(threadId || "").trim().replace(/^thread:/i, "");
  const thread = await redis.hgetall(`thread:${normalizedThreadId}`);
  if (!thread || !thread.id) {
    throw new Error("thread_not_found");
  }

  const messageId = uuidv4();
  const now = new Date().toISOString();
  const resolvedCategoryId = String(thread.categoryId || "")
    .trim()
    .replace(/^category:/i, "");
  const category = await redis.hgetall(`category:${resolvedCategoryId}`);
  const payload = JSON.stringify({
    type: "NEW_MESSAGE",
    threadId: normalizedThreadId,
    threadTitle: thread.title || "",
    categoryId: resolvedCategoryId,
    categoryName: category.name || "",
    messageId,
    authorId: EXTERNAL_REDIS_INSIGHT_AUTHOR_ID,
    authorName,
    authorEmail: "",
    contentPreview: content.slice(0, 100),
    createdAt: now,
    source: "redis_pubsub",
  });

  await redis.hset(`message:${messageId}`, {
    id: messageId,
    threadId: normalizedThreadId,
    authorId: EXTERNAL_REDIS_INSIGHT_AUTHOR_ID,
    authorName,
    content,
    createdAt: now,
    source: "redis_pubsub",
  });

  await redis.rpush(`thread:${normalizedThreadId}:messages`, messageId);
  await redis.set(`message:${messageId}:likes:count`, "0");

  console.log(`[EXTERNAL_PUBSUB] created messageId=${messageId}`);
  console.log(`[EXTERNAL_PUBSUB] pushed to thread:${normalizedThreadId}:messages`);

  console.log(
    `[EXTERNAL_PUBSUB] published thread:${normalizedThreadId}:notifications payload=${payload}`
  );
  await redis.publish(`thread:${normalizedThreadId}:notifications`, payload);

  console.log(
    `[EXTERNAL_PUBSUB] published category:${resolvedCategoryId}:notifications payload=${payload}`
  );
  await redis.publish(`category:${resolvedCategoryId}:notifications`, payload);

  return { messageId, threadId: normalizedThreadId };
}

export async function createMessage({ threadId, authorId, content }) {
  try {
    const normalizedThreadId = String(threadId || "").trim().replace(/^thread:/i, "");
    const normalizedAuthorId = String(authorId ?? "").trim();
    console.log(`[MESSAGE_CREATE] user=${normalizedAuthorId} thread=${normalizedThreadId}`);
    if (!content) {
      const error = new Error("Message content is required.");
      error.status = 400;
      throw error;
    }

    // Redis: HGETALL thread:{threadId}
    // Structure: HASH — validates target thread and gets metadata
    const thread = await redis.hgetall(`thread:${normalizedThreadId}`);
    if (!thread || !thread.id) {
      const error = new Error("Thread not found.");
      error.status = 404;
      throw error;
    }

    const messageId = uuidv4();
    const now = new Date().toISOString();

    // Redis: HSET message:{messageId} {fields}
    // Structure: HASH — stores message payload and metadata
    await redis.hset(`message:${messageId}`, {
      id: messageId,
      threadId: normalizedThreadId,
      authorId: normalizedAuthorId,
      content,
      createdAt: now,
    });

    // Redis: RPUSH thread:{threadId}:messages {messageId}
    // Structure: LIST — guarantees insertion order (chronological)
    await redis.rpush(`thread:${normalizedThreadId}:messages`, messageId);

    // Redis: HGETALL user:{authorId}
    // Structure: HASH — reads author profile for notification payload
    const author = await redis.hgetall(`user:${normalizedAuthorId}`);
    const resolvedCategoryId = String(thread.categoryId || "")
      .trim()
      .replace(/^category:/i, "");
    // Redis: HGETALL category:{categoryId}
    // Structure: HASH — reads category metadata for notification payload
    const category = await redis.hgetall(`category:${resolvedCategoryId}`);
    const payload = JSON.stringify({
      type: "NEW_MESSAGE",
      threadId: normalizedThreadId,
      threadTitle: thread.title || "",
      categoryId: resolvedCategoryId,
      categoryName: category.name || "",
      messageId,
      authorId: normalizedAuthorId,
      authorName: author.username || "",
      authorEmail: author.email || "",
      contentPreview: content.slice(0, 100),
      createdAt: now,
    });
    console.log(`[MESSAGE_CREATE] thread=${normalizedThreadId}`);
    console.log(`[MESSAGE_CREATE] categoryId resolved=${resolvedCategoryId}`);

    // Redis: PUBLISH category:{categoryId}:notifications {payload}
    // Structure: PUB/SUB — category-level realtime notifications
    console.log(
      `[PUBSUB_TEST] publishing channel=category:${resolvedCategoryId}:notifications payload=${payload}`
    );
    await redis.publish(`category:${resolvedCategoryId}:notifications`, payload);

    // Redis: PUBLISH thread:{threadId}:notifications {payload}
    // Structure: PUB/SUB — thread-level realtime notifications
    console.log(
      `[PUBSUB_TEST] publishing channel=thread:${normalizedThreadId}:notifications payload=${payload}`
    );
    await redis.publish(`thread:${normalizedThreadId}:notifications`, payload);

    return {
      id: messageId,
      threadId: normalizedThreadId,
      authorId: normalizedAuthorId,
      content,
      createdAt: now,
    };
  } catch (error) {
    throw error;
  }
}

export async function listMessagesByThread(threadId) {
  try {
    // Redis: LRANGE thread:{threadId}:messages 0 -1
    // Structure: LIST — gets message ids in chronological order
    const messageIds = await redis.lrange(`thread:${threadId}:messages`, 0, -1);

    const messages = [];
    for (const messageId of messageIds) {
      // Redis: HGETALL message:{messageId}
      // Structure: HASH — retrieves full message details
      const message = await redis.hgetall(`message:${messageId}`);
      if (message && message.id) {
        // Redis: HGETALL user:{authorId}
        // Structure: HASH — loads message author profile
        const author = await redis.hgetall(`user:${message.authorId}`);
        const displayAuthor =
          (message.authorName && String(message.authorName).trim()) ||
          author.username ||
          "unknown";

        const likes = await getLikesCount(messageId);
        messages.push({
          id: message.id,
          content: message.content,
          threadId: message.threadId,
          authorId: message.authorId,
          author: displayAuthor,
          createdAt: message.createdAt,
          likesCount: Number(likes),
        });
      }
    }
    return messages;
  } catch (error) {
    throw error;
  }
}

export async function likeMessage({ messageId, userId, conflictOnDuplicate = false }) {
  try {
    // Redis: SADD message:{messageId}:likes {userId}
    // Structure: SET — uniqueness prevents duplicate likes
    const added = await redis.sadd(`message:${messageId}:likes`, userId);
    if (!added && conflictOnDuplicate) {
      const error = new Error("Message already liked.");
      error.status = 409;
      throw error;
    }

    if (added) {
      // Redis: INCR message:{messageId}:likes:count
      // Structure: STRING counter — increments likes cache only on new like
      await redis.incr(`message:${messageId}:likes:count`);
    }

    const count = await getLikesCount(messageId);

    return { liked: Boolean(added), count };
  } catch (error) {
    throw error;
  }
}

export async function unlikeMessage({ messageId, userId }) {
  try {
    // Redis: SREM message:{messageId}:likes {userId}
    // Structure: SET — removes user like membership
    const removed = await redis.srem(`message:${messageId}:likes`, userId);

    if (removed) {
      // Redis: GET message:{messageId}:likes:count
      // Structure: STRING counter — reads current counter for safe decrement
      const rawCount = await redis.get(`message:${messageId}:likes:count`);
      const currentCount = Number(rawCount || 0);
      if (currentCount > 0) {
        // Redis: DECR message:{messageId}:likes:count
        // Structure: STRING counter — decrements cached likes count
        await redis.decr(`message:${messageId}:likes:count`);
      }
    }

    const count = await getLikesCount(messageId);

    return { liked: false, count };
  } catch (error) {
    throw error;
  }
}

export async function countMessageLikes(messageId) {
  try {
    const count = await getLikesCount(messageId);
    return { count };
  } catch (error) {
    throw error;
  }
}

export async function listMessagesByThreadForUser({ threadId, userId }) {
  try {
    const messages = await listMessagesByThread(threadId);
    const result = [];

    for (const message of messages) {
      // Redis: SISMEMBER message:{messageId}:likes {userId}
      // Structure: SET — checks if current user liked this message
      const likedByMe = await redis.sismember(`message:${message.id}:likes`, userId);
      result.push({
        ...message,
        likedByMe: Boolean(likedByMe),
        likedByCurrentUser: Boolean(likedByMe),
      });
    }

    return result;
  } catch (error) {
    throw error;
  }
}

async function getLikesCount(messageId) {
  // Redis: GET message:{messageId}:likes:count
  // Structure: STRING counter — fast likes count read if present
  const cached = await redis.get(`message:${messageId}:likes:count`);
  if (cached !== null) {
    return Number(cached);
  }

  // Redis: SCARD message:{messageId}:likes
  // Structure: SET — source of truth for likes cardinality
  const exact = await redis.scard(`message:${messageId}:likes`);

  // Redis: SET message:{messageId}:likes:count {exact}
  // Structure: STRING counter — initializes missing cache from source of truth
  await redis.set(`message:${messageId}:likes:count`, String(exact));

  return Number(exact);
}
