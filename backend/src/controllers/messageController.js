import {
  countMessageLikes,
  createMessage,
  likeMessage,
  listMessagesByThreadForUser,
  unlikeMessage,
} from "../services/messageService.js";

export async function create(req, res) {
  try {
    const message = await createMessage({
      threadId: req.params.threadId || req.params.id,
      authorId: req.auth.user.id,
      content: req.body.content,
    });
    return res.status(201).json(message);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function listByThread(req, res) {
  try {
    const messages = await listMessagesByThreadForUser({
      threadId: req.params.threadId || req.params.id,
      userId: req.auth.user.id,
    });
    return res.status(200).json(messages);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function like(req, res) {
  try {
    const result = await likeMessage({
      messageId: req.params.id,
      userId: req.auth.user.id,
      conflictOnDuplicate: true,
    });
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function unlike(req, res) {
  try {
    const result = await unlikeMessage({
      messageId: req.params.id,
      userId: req.auth.user.id,
    });
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}

export async function likes(req, res) {
  try {
    const result = await countMessageLikes(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ message: error.message });
  }
}
