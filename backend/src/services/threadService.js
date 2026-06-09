import { v4 as uuidv4 } from "uuid";
import redis from "../config/redis.js";
import { threadTitleIndexRedisKey } from "../utils/threadTitleIndex.js";
import { listMessagesByThreadForUser } from "./messageService.js";

export async function createThread({ title, content, categoryId, authorId }) {
  try {
    const normalizedCategoryId = String(categoryId || "").replace(/^category:/, "");
    if (!title || !content || !normalizedCategoryId) {
      const error = new Error("title, content and categoryId are required.");
      error.status = 400;
      throw error;
    }

    // Redis: EXISTS category:{categoryId}
    // Structure: HASH — validates category existence
    const categoryExists = await redis.exists(`category:${normalizedCategoryId}`);
    if (!categoryExists) {
      const error = new Error("Category not found.");
      error.status = 404;
      throw error;
    }

    const threadId = uuidv4();
    const now = new Date().toISOString();

    // Redis: HSET thread:{threadId} {fields}
    // Structure: HASH — stores thread metadata and initial content
    await redis.hset(`thread:${threadId}`, {
      id: threadId,
      title,
      content,
      categoryId: normalizedCategoryId,
      authorId,
      createdAt: now,
    });

    // Redis: RPUSH category:{categoryId}:threads {threadId}
    // Structure: LIST — keeps thread order for the category
    await redis.rpush(`category:${normalizedCategoryId}:threads`, threadId);

    // Redis: ZADD threads:recent {timestamp} {threadId}
    // Structure: SORTED SET — global recent thread ordering
    await redis.zadd("threads:recent", Date.now(), threadId);

    // Redis: ZADD threads:popular 0 {threadId}
    // Structure: SORTED SET — popularity score initialized to 0 views
    await redis.zadd("threads:popular", 0, threadId);

    // Redis: SET thread:title:{normalizedTitle} {threadId}
    // Structure: STRING — professor / RedisInsight lookup by title
    await redis.set(threadTitleIndexRedisKey(title), threadId);

    const threadType = await redis.type(`thread:${threadId}`);
    const categoryThreadsType = await redis.type(`category:${normalizedCategoryId}:threads`);
    const recentType = await redis.type("threads:recent");
    const popularType = await redis.type("threads:popular");
    const createdThread = await redis.hgetall(`thread:${threadId}`);
    console.log(`[THREAD_CREATE] threadId=${threadId} categoryId=${normalizedCategoryId}`);
    console.log(`[THREAD_CREATE] type(thread:${threadId})=${threadType}`);
    console.log(
      `[THREAD_CREATE] type(category:${normalizedCategoryId}:threads)=${categoryThreadsType}`
    );
    console.log(`[THREAD_CREATE] type(threads:recent)=${recentType}`);
    console.log(`[THREAD_CREATE] type(threads:popular)=${popularType}`);
    console.log(`[THREAD_CREATE] threadHash=${JSON.stringify(createdThread)}`);

    return { id: threadId, title, content, categoryId: normalizedCategoryId, authorId, createdAt: now };
  } catch (error) {
    throw error;
  }
}

export async function listThreadsByCategory(categoryId) {
  try {
    if (!categoryId) {
      const error = new Error("categoryId query param is required.");
      error.status = 400;
      throw error;
    }

    const key = `category:${categoryId}:threads`;
    // Redis: TYPE category:{categoryId}:threads
    // Structure: key metadata — verifies category thread key type
    const keyType = await redis.type(key);

    let threadIds = [];
    if (keyType === "none" || keyType === "list") {
      // Redis: LRANGE category:{categoryId}:threads 0 -1
      // Structure: LIST — retrieves ordered thread ids for a category
      threadIds = await redis.lrange(key, 0, -1);
    } else if (keyType === "set") {
      // Redis: SMEMBERS category:{categoryId}:threads
      // Structure: SET — legacy data fallback migration source
      const legacyIds = await redis.smembers(key);
      if (legacyIds.length > 0) {
        // Redis: DEL + RPUSH category:{categoryId}:threads
        // Structure: migrate legacy SET key to LIST
        await redis.del(key);
        await redis.rpush(key, ...legacyIds);
      }
      threadIds = legacyIds;
    } else if (keyType === "zset") {
      // Redis: ZRANGE category:{categoryId}:threads 0 -1
      // Structure: ZSET — legacy data fallback migration source
      const legacyIds = await redis.zrange(key, 0, -1);
      if (legacyIds.length > 0) {
        // Redis: DEL + RPUSH category:{categoryId}:threads
        // Structure: migrate legacy ZSET key to LIST
        await redis.del(key);
        await redis.rpush(key, ...legacyIds);
      }
      threadIds = legacyIds;
    } else {
      const error = new Error(
        `Invalid Redis type for ${key}. Expected LIST, got ${keyType}.`
      );
      error.status = 500;
      throw error;
    }

    const threads = [];
    for (const threadId of threadIds) {
      // Redis: HGETALL thread:{threadId}
      // Structure: HASH — loads thread details
      const thread = await redis.hgetall(`thread:${threadId}`);
      if (thread && thread.id) {
        threads.push(thread);
      }
    }
    return threads;
  } catch (error) {
    throw error;
  }
}

export async function getThreadById({ threadId, userId }) {
  try {
    // Redis: HINCRBY thread:{threadId} views 1
    // Structure: HASH — increments and stores views counter
    const views = await redis.hincrby(`thread:${threadId}`, "views", 1);

    // Redis: ZINCRBY threads:popular 1 {threadId}
    // Structure: SORTED SET — increments popularity on each view
    await redis.zincrby("threads:popular", 1, threadId);

    // Redis: HGETALL thread:{threadId}
    // Structure: HASH — reads updated thread content
    const thread = await redis.hgetall(`thread:${threadId}`);
    if (!thread || !thread.id) {
      const error = new Error("Thread not found.");
      error.status = 404;
      throw error;
    }
    thread.views = String(views);

    // Redis: ZADD users:online {timestamp} {userId}
    // Structure: SORTED SET — updates user activity timestamp
    await redis.zadd("users:online", Date.now(), userId);

    return thread;
  } catch (error) {
    throw error;
  }
}

export async function getPopularThreads() {
  try {
    // Redis: ZREVRANGE threads:popular 0 9 WITHSCORES
    // Structure: SORTED SET — gets top 10 threads by views
    const ranked = await redis.zrevrange("threads:popular", 0, 9, "WITHSCORES");

    const result = [];
    for (let i = 0; i < ranked.length; i += 2) {
      const threadId = ranked[i];
      const score = Number(ranked[i + 1] || 0);

      // Redis: HGETALL thread:{threadId}
      // Structure: HASH — enriches score with thread metadata
      const thread = await redis.hgetall(`thread:${threadId}`);
      if (thread && thread.id) {
        result.push({ ...thread, views: score });
      }
    }

    return result;
  } catch (error) {
    throw error;
  }
}

export async function getRecentThreads() {
  try {
    // Redis: ZREVRANGE threads:recent 0 19 WITHSCORES
    // Structure: SORTED SET — returns last 20 created threads
    const ranked = await redis.zrevrange("threads:recent", 0, 19, "WITHSCORES");
    const result = [];

    for (let i = 0; i < ranked.length; i += 2) {
      const threadId = ranked[i];
      const createdScore = Number(ranked[i + 1] || 0);

      // Redis: HGETALL thread:{threadId}
      // Structure: HASH — loads thread data for recent list
      const thread = await redis.hgetall(`thread:${threadId}`);
      if (thread && thread.id) {
        result.push({ ...thread, recentScore: createdScore });
      }
    }

    return result;
  } catch (error) {
    throw error;
  }
}

export async function followThread({ threadId, userId }) {
  try {
    const normalizedThreadId = String(threadId || "").trim().replace(/^thread:/i, "");
    // Redis: EXISTS thread:{threadId}
    // Structure: HASH — validates thread existence
    const exists = await redis.exists(`thread:${normalizedThreadId}`);
    if (!exists) {
      const error = new Error("Thread not found.");
      error.status = 404;
      throw error;
    }

    // Redis: SADD thread:{threadId}:followers {userId}
    // Structure: SET — stores followers for one thread
    await redis.sadd(`thread:${normalizedThreadId}:followers`, userId);

    // Redis: SADD user:{userId}:followedThreads {threadId}
    // Structure: SET — stores followed threads for one user
    await redis.sadd(`user:${userId}:followedThreads`, normalizedThreadId);

    // Redis: SMEMBERS thread:{threadId}:followers
    // Structure: SET — debug current followers for thread
    const threadFollowers = await redis.smembers(`thread:${normalizedThreadId}:followers`);
    // Redis: SMEMBERS user:{userId}:followedThreads
    // Structure: SET — debug current followed threads for user
    const followedThreads = await redis.smembers(`user:${userId}:followedThreads`);
    console.log(`[FOLLOW_THREAD] user=${userId} thread=${normalizedThreadId}`);
    console.log(`[FOLLOW_THREAD] threadFollowers=${JSON.stringify(threadFollowers)}`);
    console.log(`[FOLLOW_THREAD] userFollowedThreads=${JSON.stringify(followedThreads)}`);
    return { following: true };
  } catch (error) {
    throw error;
  }
}

export async function unfollowThread({ threadId, userId }) {
  try {
    const normalizedThreadId = String(threadId || "").trim().replace(/^thread:/i, "");
    // Redis: SREM thread:{threadId}:followers {userId}
    // Structure: SET — removes a follower from thread set
    await redis.srem(`thread:${normalizedThreadId}:followers`, userId);

    // Redis: SREM user:{userId}:followedThreads {threadId}
    // Structure: SET — removes thread from user followed set
    await redis.srem(`user:${userId}:followedThreads`, normalizedThreadId);
    return { following: false };
  } catch (error) {
    throw error;
  }
}

export async function getThreadFollowStatus({ threadId, userId }) {
  try {
    // Redis: SISMEMBER thread:{threadId}:followers {userId}
    // Structure: SET — checks whether user follows thread
    const isFollowing = await redis.sismember(`thread:${threadId}:followers`, userId);
    return { following: Boolean(isFollowing) };
  } catch (error) {
    throw error;
  }
}

export async function getThreadFullById({ threadId, userId }) {
  try {
    const thread = await getThreadById({ threadId, userId });
    const messagesRaw = await listMessagesByThreadForUser({ threadId, userId });
    const followed = await getThreadFollowStatus({ threadId, userId });

    const messages = messagesRaw.map((message) => ({
      id: message.id,
      threadId: message.threadId,
      authorId: message.authorId,
      authorName: message.author,
      content: message.content,
      createdAt: message.createdAt,
      likesCount: message.likesCount,
      likedByCurrentUser: message.likedByCurrentUser,
    }));

    return {
      thread: {
        id: thread.id,
        title: thread.title,
        categoryId: thread.categoryId,
        authorId: thread.authorId,
        views: Number(thread.views || 0),
        createdAt: thread.createdAt,
      },
      messages,
      followedByCurrentUser: followed.following,
    };
  } catch (error) {
    throw error;
  }
}

export async function deleteThreadById(threadId) {
  try {
    // Redis: HGETALL thread:{threadId}
    // Structure: HASH — load thread metadata before cascade delete
    const thread = await redis.hgetall(`thread:${threadId}`);
    if (!thread || !thread.id) {
      const error = new Error("Thread not found.");
      error.status = 404;
      throw error;
    }

    if (thread.title) {
      await redis.del(threadTitleIndexRedisKey(thread.title));
    }

    // Redis: SMEMBERS thread:{threadId}:followers
    // Structure: SET — load followers to cleanup reverse user index
    const followers = await redis.smembers(`thread:${threadId}:followers`);
    for (const userId of followers) {
      // Redis: SREM user:{userId}:followedThreads {threadId}
      // Structure: SET — remove deleted thread from user followed threads
      await redis.srem(`user:${userId}:followedThreads`, threadId);
    }

    // Redis: LRANGE thread:{threadId}:messages 0 -1
    // Structure: LIST — retrieve all message ids linked to thread
    const messageIds = await redis.lrange(`thread:${threadId}:messages`, 0, -1);

    for (const messageId of messageIds) {
      // Redis: DEL message:{messageId}
      // Structure: HASH — delete message document
      await redis.del(`message:${messageId}`);
      // Redis: DEL message:{messageId}:likes
      // Structure: SET — delete likes membership for message
      await redis.del(`message:${messageId}:likes`);
      // Redis: DEL message:{messageId}:likes:count
      // Structure: STRING — delete cached likes counter
      await redis.del(`message:${messageId}:likes:count`);
    }

    // Redis: DEL thread:{threadId}:messages
    // Structure: LIST — delete thread message index
    await redis.del(`thread:${threadId}:messages`);

    // Redis: ZREM threads:recent {threadId}
    // Structure: SORTED SET — remove from recent ranking
    await redis.zrem("threads:recent", threadId);

    // Redis: ZREM threads:popular {threadId}
    // Structure: SORTED SET — remove from popularity ranking
    await redis.zrem("threads:popular", threadId);

    // Redis: LREM category:{categoryId}:threads 0 {threadId}
    // Structure: LIST — remove thread id from category index
    await redis.lrem(`category:${thread.categoryId}:threads`, 0, threadId);

    // Redis: DEL thread:{threadId}:followers
    // Structure: SET — remove thread followers set
    await redis.del(`thread:${threadId}:followers`);

    // Redis: DEL thread:{threadId}:notifications
    // Structure: PUB/SUB channel has no persisted key, safe cleanup attempt
    await redis.del(`thread:${threadId}:notifications`);

    // Redis: DEL thread:{threadId}
    // Structure: HASH — delete thread document
    await redis.del(`thread:${threadId}`);

    return { success: true, deletedThreadId: threadId, deletedMessages: messageIds.length };
  } catch (error) {
    throw error;
  }
}
