import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import redis from "../config/redis.js";

export async function registerUser({ username, email, password }) {
  try {
    if (!username || !email || !password) {
      const error = new Error("username, email and password are required.");
      error.status = 400;
      throw error;
    }

    // Redis: GET user:email:{email}
    // Structure: STRING — maps email to userId
    const existingUserId = await redis.get(`user:email:${email.toLowerCase().trim()}`);
    if (existingUserId) {
      const error = new Error("Email already registered.");
      error.status = 409;
      throw error;
    }

    const userId = uuidv4();
    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString();

    const normalizedEmail = email.toLowerCase().trim();

    // Redis: HSET user:{userId} {fields}
    // Structure: HASH — stores data for new user 
    await redis.hset(`user:${userId}`, {
      id: userId,
      username,
      email: normalizedEmail,
      passwordHash,
      createdAt: now,
    });

    // Redis: SET user:email:{email} {userId}
    // Structure: STRING — index for fin the user easily by email
    await redis.set(`user:email:${normalizedEmail}`, userId);

    // Redis: XADD for add event in the  stream(app) / stream: historique for events * ...
    // Structure: STREAM — registration queue requested by specification
    await redis.xadd(
      "stream:user:registrations",
      "*",
      "type",
      "REGISTERED",
      "userId",
      userId,
      "email",
      normalizedEmail,
      "createdAt",
      now
    );
    console.log(`[AUTH_QUEUE] user registration queued userId=${userId}`);

    const registeredPayload = JSON.stringify({
      type: "USER_REGISTERED",
      userId,
      email: normalizedEmail,
      createdAt: now,
    });
    await redis.publish("auth:user:registered", registeredPayload);
    console.log("[AUTH_PUBSUB] published auth:user:registered");

    return { id: userId, username, email: normalizedEmail, createdAt: now };
  } catch (error) {
    throw error;
  }
}

export async function loginUser({ email, password }) {
  try {
    if (!email || !password) {
      const error = new Error("email and password are required.");
      error.status = 400;
      throw error;
    }

    // Redis: GET user:email:{email}
    // Structure: STRING — resolves email to userId
    const normalizedEmail = email.toLowerCase().trim();
    const userId = await redis.get(`user:email:${normalizedEmail}`);
    if (!userId) {
      const error = new Error("Invalid credentials.");
      error.status = 401;
      throw error;
    }

    // Redis: HGETALL user:{userId}
    // Structure: HASH — reads all infos for the user
    const user = await redis.hgetall(`user:${userId}`);
    if (!user || !user.id) {
      const error = new Error("Invalid credentials.");
      error.status = 401;
      throw error;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash || "");
    if (!isValid) {
      const error = new Error("Invalid credentials.");
      error.status = 401;
      throw error;
    }

    const token = uuidv4();

    // Redis: SETEX session:{token} 86400 {userId}
    // Structure: STRING + TTL — stores auth session valid for 24h
    await redis.setex(`session:${token}`, 86400, userId);
    const ttl = await redis.ttl(`session:${token}`);
    console.log(`[AUTH_SESSION] created session:${token} ttl=${ttl}`);

    const loggedInPayload = JSON.stringify({
      type: "USER_LOGGED_IN",
      userId: user.id,
      email: user.email,
      createdAt: new Date().toISOString(),
    });
    await redis.publish("auth:user:logged_in", loggedInPayload);
    console.log("[AUTH_PUBSUB] published auth:user:logged_in");

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        createdAt: user.createdAt,
      },
    };
  } catch (error) {
    throw error;
  }
}

export async function logoutUser(token) {
  try {
    if (!token) {
      const error = new Error("Token is required.");
      error.status = 400;
      throw error;
    }

    // Redis: DEL session:{token}
    // Structure: STRING + TTL — removes the active session key
    await redis.del(`session:${token}`);
    console.log(`[AUTH_SESSION] deleted session:${token}`);
    return { success: true };
  } catch (error) {
    throw error;
  }
}

export async function getAuthDebug(token) {
  const userId = await redis.get(`session:${token}`);
  const ttl = await redis.ttl(`session:${token}`);
  const user = userId ? await redis.hgetall(`user:${userId}`) : null;
  return {
    tokenReceived: Boolean(token),
    sessionExistsInRedis: Boolean(userId),
    sessionTtl: ttl,
    userId: userId || "",
    email: user?.email || "",
  };
}

export async function getCurrentUser(token) {
  try {
    if (!token) {
      const error = new Error("Token is required.");
      error.status = 400;
      throw error;
    }

    // Redis: GET session:{token}
    // Structure: STRING + TTL — resolves session token to userId
    const userId = await redis.get(`session:${token}`);
    if (!userId) {
      const error = new Error("Invalid or expired session.");
      error.status = 401;
      throw error;
    }

    // Redis: HGETALL user:{userId}
    // Structure: HASH — returns authenticated user profile
    const user = await redis.hgetall(`user:${userId}`);
    if (!user || !user.id) {
      const error = new Error("User not found.");
      error.status = 404;
      throw error;
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      createdAt: user.createdAt,
    };
  } catch (error) {
    throw error;
  }
}
