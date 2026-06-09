import redis from "../config/redis.js";

export async function getOnlineUsers() {
  try {
    // Redis: ZREVRANGE users:online 0 -1 WITHSCORES
    // Structure: SORTED SET — returns active users ordered by last activity
    const rows = await redis.zrevrange("users:online", 0, -1, "WITHSCORES");
    const users = [];

    for (let i = 0; i < rows.length; i += 2) {
      const userId = rows[i];
      const lastActivity = Number(rows[i + 1] || 0);

      // Redis: EXISTS online:user:{userId}
      // Structure: STRING + TTL — validates explicit online key still alive
      const isStillOnline = await redis.exists(`online:user:${userId}`);
      if (!isStillOnline) {
        // Redis: ZREM users:online {userId}
        // Structure: SORTED SET — removes expired users from ranking set
        await redis.zrem("users:online", userId);
        continue;
      }

      // Redis: HGETALL user:{userId}
      // Structure: HASH — enrich online record with profile data
      const user = await redis.hgetall(`user:${userId}`);
      if (user && user.id) {
        users.push({
          id: user.id,
          username: user.username,
          lastActivity,
        });
      }
    }

    return users;
  } catch (error) {
    throw error;
  }
}

export function createNotificationSubscriber() {
  return redis.duplicate({
    enableReadyCheck: false,
    maxRetriesPerRequest: null,
  });
}
