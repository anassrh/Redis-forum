import redis from "../config/redis.js";

export default async function authMiddleware(req, res, next) {
  try {
    const authorization = req.headers.authorization || "";
    const queryToken = req.query?.token || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.replace("Bearer ", "").trim()
      : String(queryToken).trim();

    if (!token) {
      return res.status(401).json({ message: "Authentication token is required." });
    }

    // Redis: GET session:{token}
    // Structure: STRING + TTL — resolves token to userId
    const sessionUserId = await redis.get(`session:${token}`);
    const userId = String(sessionUserId || "").trim();
    if (!userId) {
      return res.status(401).json({ message: "Invalid or expired session." });
    }

    // Redis: HGETALL user:{userId}
    // Structure: HASH — loads user profile
    const user = await redis.hgetall(`user:${userId}`);
    if (!user || !user.id) {
      return res.status(401).json({ message: "User not found." });
    }

    const normalizedId = String(user.id ?? "").trim() || userId;
    req.auth = { token, user: { ...user, id: normalizedId } };

    // Redis: ZADD users:online {timestamp} {userId}
    // Structure: SORTED SET — stores last activity timestamp for online tracking
    await redis.zadd("users:online", Date.now(), userId);

    // Redis: SETEX online:user:{userId} 300 1
    // Structure: STRING + TTL — explicit online presence expiration per user
    await redis.setex(`online:user:${userId}`, 300, "1");

    next();
  } catch (error) {
    return res.status(500).json({ message: "Authentication middleware failed.", error: error.message });
  }
}
