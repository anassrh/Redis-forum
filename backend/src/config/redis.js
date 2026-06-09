import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

const REDIS_HOST = process.env.REDIS_HOST || "127.0.0.1";
const REDIS_PORT = Number(process.env.REDIS_PORT || 6379);
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || undefined;
const REDIS_DB = Number(process.env.REDIS_DB || 0);
const REDIS_URL = process.env.REDIS_URL || "";

const options = {
  host: REDIS_HOST,
  port: REDIS_PORT,
  password: REDIS_PASSWORD,
  db: REDIS_DB,
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
  retryStrategy: (attempt) => {
    const delay = Math.min(attempt * 200, 2000);
    console.warn(`[Redis] reconnect attempt #${attempt} in ${delay}ms`);
    return delay;
  },
};

const redis = REDIS_URL ? new Redis(REDIS_URL, options) : new Redis(options);

redis.on("connect", () => {
  console.log(`[Redis] connected (${REDIS_URL || `${REDIS_HOST}:${REDIS_PORT}`})`);
});

redis.on("ready", () => {
  console.log("[Redis] ready");
});

redis.on("error", (error) => {
  console.error("[Redis] connection error:", error.message);
});

export async function waitForRedisConnection(retries = 20, delayMs = 500) {
  for (let i = 1; i <= retries; i += 1) {
    try {
      await redis.ping();
      return;
    } catch (error) {
      if (i === retries) {
        throw new Error(`Redis unavailable after ${retries} attempts: ${error.message}`);
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

export default redis;
