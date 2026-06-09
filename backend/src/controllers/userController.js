import { createNotificationSubscriber, getOnlineUsers } from "../services/userService.js";
import redis from "../config/redis.js";

function normalizeUserId(value) {
  return String(value ?? "").trim();
}

function normalizeFollowedCategoryId(value) {
  return String(value ?? "").trim().replace(/^category:/i, "");
}

function normalizeFollowedThreadId(value) {
  return String(value ?? "").trim().replace(/^thread:/i, "");
}

export async function online(req, res) {
  try {
    const users = await getOnlineUsers();
    return res.status(200).json(users);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function notificationsStream(req, res) {
  try {
    const subscriber = createNotificationSubscriber();
    const token = String(req.query?.token || "").trim();
    console.log(`[SSE_TEST] token received ${token ? "yes" : "no"}`);
    console.log(`[SSE_TEST] session found ${req.auth?.user?.id ? "yes" : "no"}`);
    const userId = normalizeUserId(req.auth.user.id);
    console.log(`[SSE_TEST] userId=${userId}`);

    // Redis: SMEMBERS user:{userId}:followedCategories
    // Structure: SET — list of categories followed by current user
    const followedCategoryIdsRaw = await redis.smembers(`user:${userId}:followedCategories`);
    // Redis: SMEMBERS user:{userId}:followedThreads
    // Structure: SET — list of threads followed by current user
    const followedThreadIdsRaw = await redis.smembers(`user:${userId}:followedThreads`);

    const followedCategoryIds = followedCategoryIdsRaw
      .map(normalizeFollowedCategoryId)
      .filter(Boolean);
    const followedThreadIds = followedThreadIdsRaw.map(normalizeFollowedThreadId).filter(Boolean);

    const categoryChannels = followedCategoryIds.map(
      (categoryId) => `category:${categoryId}:notifications`
    );
    const threadChannels = followedThreadIds.map((threadId) => `thread:${threadId}:notifications`);
    const channels = [...new Set([...categoryChannels, ...threadChannels])];
    const sentMessageIds = new Set();

    console.log(`[SSE_TEST] followedCategories(raw)=${JSON.stringify(followedCategoryIdsRaw)}`);
    console.log(`[SSE_TEST] followedThreads(raw)=${JSON.stringify(followedThreadIdsRaw)}`);
    console.log(`[SSE_TEST] followedCategories(normalized)=${JSON.stringify(followedCategoryIds)}`);
    console.log(`[SSE_TEST] followedThreads(normalized)=${JSON.stringify(followedThreadIds)}`);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();
    res.write(`data: ${JSON.stringify({ type: "SSE_CONNECTED", userId, ts: Date.now() })}\n\n`);

    const heartbeat = setInterval(() => {
      res.write(`event: heartbeat\ndata: ${JSON.stringify({ ok: true, ts: Date.now() })}\n\n`);
    }, 30000);

    subscriber.on("message", (_channel, payload) => {
      console.log(`[SUBSCRIBER_TEST] received channel=${_channel} payload=${payload}`);
      try {
        const parsed = JSON.parse(payload);
        const authorNorm = normalizeUserId(parsed.authorId);
        console.log(`[SUBSCRIBER_TEST] currentUser=${userId}`);
        console.log(`[SUBSCRIBER_TEST] authorId(raw)=${parsed.authorId} authorId(norm)=${authorNorm}`);
        if (parsed.messageId && sentMessageIds.has(parsed.messageId)) {
          console.log("[SUBSCRIBER_TEST] sent to client no reason=duplicate_message");
          return;
        }
        if (authorNorm && authorNorm === userId) {
          console.log("[SUBSCRIBER_TEST] sent to client no reason=author_is_current_user");
          return;
        }
        if (parsed.messageId) {
          sentMessageIds.add(parsed.messageId);
          if (sentMessageIds.size > 200) {
            const firstKey = sentMessageIds.values().next().value;
            sentMessageIds.delete(firstKey);
          }
        }
      } catch {
        // ignore parse failures and still forward raw payload
      }
      console.log("[SUBSCRIBER_TEST] sent to client yes reason=valid_notification");
      res.write(`data: ${payload}\n\n`);
    });

    subscriber.on("error", (error) => {
      console.error(`[SSE] redis subscriber error for user ${userId}:`, error.message);
    });

    if (channels.length > 0) {
      // Redis: SUBSCRIBE category:{categoryId}:notifications
      // Structure: PUB/SUB — subscribes user stream to followed category channels
      await subscriber.subscribe(...channels);
      for (const channel of channels) {
        console.log(`[SSE_TEST] subscribing channel=${channel}`);
      }
    } else {
      console.log(`[SSE] user ${userId} has no followed categories/threads yet`);
    }

    req.on("close", async () => {
      clearInterval(heartbeat);
      if (channels.length > 0) {
        await subscriber.unsubscribe(...channels);
      }
      await subscriber.quit();
      console.log(`[SSE] disconnected user ${userId}`);
      res.end();
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function debugRealtime(req, res) {
  try {
    const currentUserId = normalizeUserId(req.auth.user.id);
    const threadId = String(req.params.threadId || "").replace(/^thread:/, "");
    const threadKey = `thread:${threadId}`;

    // Redis: HGETALL thread:{threadId}
    // Structure: HASH — load thread metadata for realtime debug
    const thread = await redis.hgetall(threadKey);
    const categoryId = thread?.categoryId || "";

    // Redis: SMEMBERS user:{userId}:followedThreads
    // Structure: SET — user followed threads
    const followedThreads = await redis.smembers(`user:${currentUserId}:followedThreads`);
    // Redis: SMEMBERS user:{userId}:followedCategories
    // Structure: SET — user followed categories
    const followedCategories = await redis.smembers(`user:${currentUserId}:followedCategories`);
    // Redis: SMEMBERS thread:{threadId}:followers
    // Structure: SET — followers of thread
    const threadFollowers = await redis.smembers(`thread:${threadId}:followers`);
    // Redis: SMEMBERS category:{categoryId}:followers
    // Structure: SET — followers of category
    const categoryFollowers = categoryId
      ? await redis.smembers(`category:${categoryId}:followers`)
      : [];

    const redisTypes = {
      [threadKey]: await redis.type(threadKey),
      [`thread:${threadId}:followers`]: await redis.type(`thread:${threadId}:followers`),
      [`user:${currentUserId}:followedThreads`]: await redis.type(
        `user:${currentUserId}:followedThreads`
      ),
      [`category:${categoryId}:followers`]: categoryId
        ? await redis.type(`category:${categoryId}:followers`)
        : "none",
      [`user:${currentUserId}:followedCategories`]: await redis.type(
        `user:${currentUserId}:followedCategories`
      ),
    };

    return res.status(200).json({
      currentUserId,
      threadId,
      thread,
      categoryId,
      followedThreads,
      followedCategories,
      threadFollowers,
      categoryFollowers,
      redisTypes,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}
