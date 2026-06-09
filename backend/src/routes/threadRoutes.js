import { Router } from "express";
import authMiddleware from "../middleware/auth.js";
import {
  create,
  follow,
  followStatus,
  full,
  getById,
  list,
  popular,
  recent,
  remove,
  unfollow,
} from "../controllers/threadController.js";
import { create as createMessage, listByThread } from "../controllers/messageController.js";

const router = Router();

router.get("/recent", authMiddleware, recent);
router.get("/popular", authMiddleware, popular);
router.post("/", authMiddleware, create);
router.get("/", authMiddleware, list);
router.get("/:id/full", authMiddleware, full);
router.post("/:id/follow", authMiddleware, follow);
router.delete("/:id/follow", authMiddleware, unfollow);
router.delete("/:id", authMiddleware, remove);
router.get("/:id/follow-status", authMiddleware, followStatus);
router.get("/:id", authMiddleware, getById);
router.post("/:threadId/messages", authMiddleware, createMessage);
router.get("/:threadId/messages", authMiddleware, listByThread);

export default router;
