import { Router } from "express";
import authMiddleware from "../middleware/auth.js";
import {
  create,
  follow,
  list,
  remove,
  threadsByCategory,
  unfollow,
} from "../controllers/categoryController.js";

const router = Router();

router.get("/", authMiddleware, list);
router.post("/", authMiddleware, create);
router.post("/:id/follow", authMiddleware, follow);
router.delete("/:id/follow", authMiddleware, unfollow);
router.delete("/:id", authMiddleware, remove);
router.get("/:id/threads", authMiddleware, threadsByCategory);

export default router;
