import { v4 as uuidv4 } from "uuid";
import redis from "../config/redis.js";
import { deleteThreadById } from "./threadService.js";

export async function createCategory({ name, description, createdBy }) {
  try {
    if (!name) {
      const error = new Error("Category name is required.");
      error.status = 400;
      throw error;
    }

    const categoryId = uuidv4();
    const now = new Date().toISOString();

    // Redis: HSET category:{categoryId} {fields}
    // Structure: HASH — stores category metadata
    await redis.hset(`category:${categoryId}`, {
      id: categoryId,
      name,
      description: description || "",
      createdBy,
      createdAt: now,
    });

    // Redis: SADD categories {categoryId} ++add id  du categorie dans le set global categories dans un set
    
    // Structure: SET — global category id registry
    await redis.sadd("categories", categoryId);

    const categoryType = await redis.type(`category:${categoryId}`);
    const categoriesType = await redis.type("categories");
    console.log(`[CATEGORY_CREATE] categoryId=${categoryId} type(category:${categoryId})=${categoryType}`);
    console.log(`[CATEGORY_CREATE] type(categories)=${categoriesType}`);

    return {
      id: categoryId,
      name,
      description: description || "",
      createdBy,
      createdAt: now,
    };
  } catch (error) {
    throw error;
  }
}

export async function listCategories() {
  try {
    // Redis: SMEMBERS categories
    // Structure: SET — retrieves all category ids
    const categoryIds = await redis.smembers("categories");

    const categories = [];
    for (const categoryId of categoryIds) {
      // Redis: HGETALL category:{categoryId}
      // Structure: HASH — loads category details
      const category = await redis.hgetall(`category:${categoryId}`);
      if (category && category.id) {
        categories.push(category);
      }
    }

    return categories;
  } catch (error) {
    throw error;
  }
}

export async function listCategoriesForUser(userId) {
  try {
    const categories = await listCategories();
    const result = [];

    for (const category of categories) {
      // Redis: SISMEMBER user:{userId}:followedCategories {categoryId}
      // Structure: SET — checks follow state for current user
      const isFollowed = await redis.sismember(
        `user:${userId}:followedCategories`,
        category.id
      );
      result.push({ ...category, isFollowed: Boolean(isFollowed) });
    }

    return result;
  } catch (error) {
    throw error;
  }
}

export async function followCategory({ userId, categoryId }) {
  try {
    const normalizedCategoryId = String(categoryId || "").trim().replace(/^category:/i, "");
    // Redis: EXISTS category:{categoryId}
    // Structure: HASH — validates category existence
    const exists = await redis.exists(`category:${normalizedCategoryId}`);
    if (!exists) {
      const error = new Error("Category not found.");
      error.status = 404;
      throw error;
    }

    // Redis: SADD user:{userId}:followedCategories {categoryId}
    // Structure: SET — stores followed categories for one user
    await redis.sadd(`user:${userId}:followedCategories`, normalizedCategoryId);

    // Redis: SADD category:{categoryId}:followers {userId}
    // Structure: SET — stores all followers of a category
    await redis.sadd(`category:${normalizedCategoryId}:followers`, userId);

    const categoryFollowers = await redis.smembers(`category:${normalizedCategoryId}:followers`);
    const userFollowedCategories = await redis.smembers(`user:${userId}:followedCategories`);
    console.log(`[FOLLOW_CATEGORY] user=${userId} category=${normalizedCategoryId}`);
    console.log(`[FOLLOW_CATEGORY] categoryFollowers=${JSON.stringify(categoryFollowers)}`);
    console.log(`[FOLLOW_CATEGORY] userFollowedCategories=${JSON.stringify(userFollowedCategories)}`);

    return { following: true };
  } catch (error) {
    throw error;
  }
}

export async function unfollowCategory({ userId, categoryId }) {
  try {
    const normalizedCategoryId = String(categoryId || "").trim().replace(/^category:/i, "");
    // Redis: SREM user:{userId}:followedCategories {categoryId}
    // Structure: SET — removes category from user follow set
    await redis.srem(`user:${userId}:followedCategories`, normalizedCategoryId);

    // Redis: SREM category:{categoryId}:followers {userId}
    // Structure: SET — removes user from category followers
    await redis.srem(`category:${normalizedCategoryId}:followers`, userId);

    return { following: false };
  } catch (error) {
    throw error;
  }
}

export async function isFollowingCategory({ userId, categoryId }) {
  try {
    // Redis: SISMEMBER user:{userId}:followedCategories {categoryId}
    // Structure: SET — checks if user follows category
    const isFollowing = await redis.sismember(
      `user:${userId}:followedCategories`,
      categoryId
    );
    return { following: Boolean(isFollowing) };
  } catch (error) {
    throw error;
  }
}

export async function listThreadsByCategory(categoryId) {
  try {
    const key = `category:${categoryId}:threads`;
    // Redis: TYPE category:{categoryId}:threads
    // Structure: key metadata — validates expected LIST storage type
    const keyType = await redis.type(key);

    let threadIds = [];
    if (keyType === "none" || keyType === "list") {
      // Redis: LRANGE category:{categoryId}:threads 0 -1
      // Structure: LIST — ordered list of thread ids for a category
      threadIds = await redis.lrange(key, 0, -1);
    } else if (keyType === "set") {
      // Redis: SMEMBERS category:{categoryId}:threads
      // Structure: SET — legacy fallback for old data before migration
      const legacyIds = await redis.smembers(key);
      if (legacyIds.length > 0) {
        // Redis: DEL + RPUSH category:{categoryId}:threads
        // Structure: migrate legacy SET key to LIST for consistency
        await redis.del(key);
        await redis.rpush(key, ...legacyIds);
      }
      threadIds = legacyIds;
    } else if (keyType === "zset") {
      // Redis: ZRANGE category:{categoryId}:threads 0 -1
      // Structure: ZSET — legacy fallback migration source
      const legacyIds = await redis.zrange(key, 0, -1);
      if (legacyIds.length > 0) {
        // Redis: DEL + RPUSH category:{categoryId}:threads
        // Structure: migrate legacy ZSET key to LIST for consistency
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

export async function deleteCategoryById(categoryId) {
  try {
    // Redis: EXISTS category:{categoryId}
    // Structure: HASH — validates category existence before deletion
    const exists = await redis.exists(`category:${categoryId}`);
    if (!exists) {
      const error = new Error("Category not found.");
      error.status = 404;
      throw error;
    }

    // Redis: TYPE category:{categoryId}:threads
    // Structure: key metadata — detect storage type for category thread index
    const threadsKey = `category:${categoryId}:threads`;
    const keyType = await redis.type(threadsKey);
    let threadIds = [];
    if (keyType === "list" || keyType === "none") {
      // Redis: LRANGE category:{categoryId}:threads 0 -1
      // Structure: LIST — ordered category thread ids
      threadIds = await redis.lrange(threadsKey, 0, -1);
    } else if (keyType === "set") {
      // Redis: SMEMBERS category:{categoryId}:threads
      // Structure: SET — legacy fallback
      threadIds = await redis.smembers(threadsKey);
    } else if (keyType === "zset") {
      // Redis: ZRANGE category:{categoryId}:threads 0 -1
      // Structure: ZSET — legacy fallback
      threadIds = await redis.zrange(threadsKey, 0, -1);
    } else {
      const error = new Error(`Invalid Redis type for ${threadsKey}: ${keyType}`);
      error.status = 500;
      throw error;
    }

    for (const threadId of threadIds) {
      await deleteThreadById(threadId);
    }

    // Redis: SMEMBERS category:{categoryId}:followers
    // Structure: SET — read followers to cleanup reverse user index
    const followers = await redis.smembers(`category:${categoryId}:followers`);
    for (const userId of followers) {
      // Redis: SREM user:{userId}:followedCategories {categoryId}
      // Structure: SET — remove deleted category from user follows
      await redis.srem(`user:${userId}:followedCategories`, categoryId);
    }

    // Redis: DEL category:{categoryId}:followers
    // Structure: SET — remove category followers set
    await redis.del(`category:${categoryId}:followers`);

    // Redis: DEL category:{categoryId}:threads
    // Structure: LIST — remove category thread index key
    await redis.del(`category:${categoryId}:threads`);

    // Redis: DEL category:{categoryId}
    // Structure: HASH — delete category document
    await redis.del(`category:${categoryId}`);

    // Redis: SREM categories {categoryId}
    // Structure: SET — remove category from global categories set
    await redis.srem("categories", categoryId);

    return { success: true, deletedCategoryId: categoryId, deletedThreads: threadIds.length };
  } catch (error) {
    throw error;
  }
}
