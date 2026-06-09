import {
  createThread,
  deleteThreadById,
  followThread,
  getThreadFollowStatus,
  getThreadFullById,
  getPopularThreads,
  getRecentThreads,
  getThreadById,
  listThreadsByCategory,
  unfollowThread,
} from "../services/threadService.js";

export async function create(req, res) {
  try {
    const thread = await createThread({
      ...req.body,
      authorId: req.auth.user.id,
    });
    return res.status(201).json(thread);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function list(req, res) {
  try {
    const threads = await listThreadsByCategory(req.query.categoryId);
    return res.status(200).json(threads);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function getById(req, res) {
  try {
    const thread = await getThreadById({
      threadId: req.params.id,
      userId: req.auth.user.id,
    });
    return res.status(200).json(thread);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function popular(req, res) {
  try {
    const result = await getPopularThreads();
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function recent(req, res) {
  try {
    const result = await getRecentThreads();
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function full(req, res) {
  try {
    const result = await getThreadFullById({
      threadId: req.params.id,
      userId: req.auth.user.id,
    });
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function follow(req, res) {
  try {
    const result = await followThread({
      threadId: req.params.id,
      userId: req.auth.user.id,
    });
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function unfollow(req, res) {
  try {
    const result = await unfollowThread({
      threadId: req.params.id,
      userId: req.auth.user.id,
    });
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function followStatus(req, res) {
  try {
    const result = await getThreadFollowStatus({
      threadId: req.params.id,
      userId: req.auth.user.id,
    });
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function remove(req, res) {
  try {
    const result = await deleteThreadById(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}
