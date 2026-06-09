import redis from "../config/redis.js";
import { threadTitleIndexRedisKey } from "../utils/threadTitleIndex.js";
import { ingestExternalRedisInsightMessage } from "./messageService.js";

export const EXTERNAL_MESSAGES_CHANNEL = "redisforum:external:messages";

function createSubscriberClient() {
  return redis.duplicate({
    enableReadyCheck: false,
    maxRetriesPerRequest: null,
  });
}

async function scanIdsForMatchingTitle(threadIds, needleLower) {
  for (const id of threadIds) {
    const t = await redis.hgetall(`thread:${id}`);
    if (t?.title && String(t.title).trim().toLowerCase() === needleLower) {
      return id;
    }
  }
  return null;
}

/**
 * Fallback when thread:title:{slug} is missing (anciens threads).
 */
async function resolveThreadIdByTitle(threadTitle) {
  const needle = String(threadTitle).trim().toLowerCase();
  const indexKey = threadTitleIndexRedisKey(threadTitle);
  const fromIndex = await redis.get(indexKey);
  if (fromIndex) {
    const exists = await redis.exists(`thread:${fromIndex}`);
    if (exists) return { threadId: fromIndex, indexKey };
  }

  const recentIds = await redis.zrevrange("threads:recent", 0, 999);
  let matchId = await scanIdsForMatchingTitle(recentIds, needle);
  if (!matchId) {
    const categoryIds = await redis.smembers("categories");
    for (const categoryId of categoryIds) {
      const key = `category:${categoryId}:threads`;
      const keyType = await redis.type(key);
      let threadIds = [];
      if (keyType === "list" || keyType === "none") {
        threadIds = await redis.lrange(key, 0, -1);
      } else if (keyType === "set") {
        threadIds = await redis.smembers(key);
      } else if (keyType === "zset") {
        threadIds = await redis.zrange(key, 0, -1);
      }
      matchId = await scanIdsForMatchingTitle(threadIds, needle);
      if (matchId) break;
    }
  }

  if (!matchId) return null;
  await redis.set(indexKey, matchId);
  return { threadId: matchId, indexKey };
}

async function resolveThreadIdFromPayload(parsed) {
  const rawThreadId = parsed.threadId;
  if (rawThreadId !== undefined && rawThreadId !== null && String(rawThreadId).trim() !== "") {
    const threadId = String(rawThreadId).trim().replace(/^thread:/i, "");
    const exists = await redis.exists(`thread:${threadId}`);
    if (!exists) {
      throw new Error("thread_id_not_found");
    }
    return threadId;
  }

  const title = parsed.threadTitle;
  if (title === undefined || title === null || String(title).trim() === "") {
    throw new Error("missing_thread_title_or_thread_id");
  }

  const resolved = await resolveThreadIdByTitle(title);
  if (!resolved) {
    throw new Error("thread_title_not_found");
  }
  return resolved.threadId;
}

async function handleIncomingMessage(_channel, rawPayload) {
  console.log(`[EXTERNAL_PUBSUB] received raw=${rawPayload}`);
  let parsed;
  try {
    parsed = JSON.parse(rawPayload);
  } catch {
    console.log("[EXTERNAL_PUBSUB] error reason=invalid_json");
    return;
  }

  console.log(
    `[EXTERNAL_PUBSUB] parsed threadTitle=${parsed.threadTitle ?? ""} threadId=${parsed.threadId ?? ""}`
  );

  const content = parsed.content;
  if (content === undefined || content === null || String(content).trim() === "") {
    console.log("[EXTERNAL_PUBSUB] error reason=empty_content");
    return;
  }

  try {
    const threadId = await resolveThreadIdFromPayload(parsed);
    console.log(`[EXTERNAL_PUBSUB] resolved threadId=${threadId}`);
    const authorName =
      parsed.authorName !== undefined && parsed.authorName !== null
        ? String(parsed.authorName).trim()
        : "RedisInsight";
    await ingestExternalRedisInsightMessage({
      threadId,
      authorName: authorName || "RedisInsight",
      content: String(content),
    });
  } catch (err) {
    console.log(`[EXTERNAL_PUBSUB] error reason=${err.message}`);
  }
}

export function startExternalMessagesSubscriber() {
  const subscriber = createSubscriberClient();

  subscriber.on("error", (err) => {
    console.error("[EXTERNAL_PUBSUB] subscriber connection error:", err.message);
  });

  subscriber.on("message", (channel, message) => {
    if (channel !== EXTERNAL_MESSAGES_CHANNEL) return;
    void handleIncomingMessage(channel, message);
  });

  subscriber
    .subscribe(EXTERNAL_MESSAGES_CHANNEL)
    .then(() => {
      console.log(`[EXTERNAL_PUBSUB] subscribed to ${EXTERNAL_MESSAGES_CHANNEL}`);
    })
    .catch((err) => {
      console.error("[EXTERNAL_PUBSUB] subscribe failed:", err.message);
    });

  return subscriber;
}
