import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import redis, { waitForRedisConnection } from "../config/redis.js";

async function seed() {
  try {
    await waitForRedisConnection();
    console.log("Seeding Redis forum data...");

    // Passwords in plain text for test users:
    // user1 => password123
    // user2 => password123
    // user3 => password123
    const users = [
      { username: "user1", email: "user1@example.com", password: "password123" },
      { username: "user2", email: "user2@example.com", password: "password123" },
      { username: "user3", email: "user3@example.com", password: "password123" },
    ];

    const userIds = [];
    for (const user of users) {
      const userId = uuidv4();
      const passwordHash = await bcrypt.hash(user.password, 10);
      const createdAt = new Date().toISOString();

      // Redis: HSET user:{userId} {fields}
      // Structure: HASH — stores user profile
      await redis.hset(`user:${userId}`, {
        id: userId,
        username: user.username,
        email: user.email,
        passwordHash,
        createdAt,
      });

      // Redis: SET user:email:{email} {userId}
      // Structure: STRING — email to userId index
      await redis.set(`user:email:${user.email}`, userId);
      userIds.push(userId);
    }

    const categories = [
      { name: "General", description: "General discussions" },
      { name: "Redis Tips", description: "Redis specific tips and best practices" },
    ];
    const categoryIds = [];
    for (const category of categories) {
      const categoryId = uuidv4();
      // Redis: HSET category:{categoryId} {fields}
      // Structure: HASH — category metadata
      await redis.hset(`category:${categoryId}`, {
        id: categoryId,
        name: category.name,
        description: category.description,
        createdBy: userIds[0],
        createdAt: new Date().toISOString(),
      });
      // Redis: SADD categories {categoryId}
      // Structure: SET — category index
      await redis.sadd("categories", categoryId);
      categoryIds.push(categoryId);
    }

    const threads = [
      { title: "Welcome to the forum", content: "Introduce yourself!", categoryId: categoryIds[0], authorId: userIds[0] },
      { title: "Best Redis data type?", content: "Which type do you use most?", categoryId: categoryIds[1], authorId: userIds[1] },
      { title: "Redis with Node.js", content: "Share your patterns.", categoryId: categoryIds[1], authorId: userIds[2] },
    ];

    const threadIds = [];
    for (const thread of threads) {
      const threadId = uuidv4();
      // Redis: HSET thread:{threadId} {fields}
      // Structure: HASH — thread document
      await redis.hset(`thread:${threadId}`, {
        id: threadId,
        title: thread.title,
        content: thread.content,
        categoryId: thread.categoryId,
        authorId: thread.authorId,
        createdAt: new Date().toISOString(),
      });
      // Redis: SADD category:{categoryId}:threads {threadId}
      // Structure: SET — thread ids by category
      await redis.sadd(`category:${thread.categoryId}:threads`, threadId);
      // Redis: ZADD threads:popular 0 {threadId}
      // Structure: SORTED SET — initialize popularity
      await redis.zadd("threads:popular", 0, threadId);
      threadIds.push(threadId);
    }

    const messages = [
      { threadId: threadIds[0], authorId: userIds[1], content: "Hi everyone, glad to be here!" },
      { threadId: threadIds[0], authorId: userIds[2], content: "Hello folks!" },
      { threadId: threadIds[1], authorId: userIds[0], content: "I use HASH and ZSET the most." },
    ];

    const messageIds = [];
    for (const message of messages) {
      const messageId = uuidv4();
      // Redis: HSET message:{messageId} {fields}
      // Structure: HASH — message payload
      await redis.hset(`message:${messageId}`, {
        id: messageId,
        threadId: message.threadId,
        authorId: message.authorId,
        content: message.content,
        createdAt: new Date().toISOString(),
      });
      // Redis: RPUSH thread:{threadId}:messages {messageId}
      // Structure: LIST — chronological order of messages
      await redis.rpush(`thread:${message.threadId}:messages`, messageId);
      messageIds.push(messageId);
    }

    // Redis: SADD message:{messageId}:likes {userId}
    // Structure: SET — unique user likes
    await redis.sadd(`message:${messageIds[0]}:likes`, userIds[0], userIds[2]);
    await redis.sadd(`message:${messageIds[1]}:likes`, userIds[1]);

    console.log("Seed completed successfully.");
    redis.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error.message);
    redis.disconnect();
    process.exit(1);
  }
}

seed();
