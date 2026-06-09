import { Router } from "express";
import authMiddleware from "../middleware/auth.js";
import { like, likes, unlike } from "../controllers/messageController.js";

const router = Router();

router.post("/:id/like", authMiddleware, like);
router.delete("/:id/like", authMiddleware, unlike);
router.get("/:id/likes", authMiddleware, likes);

export default router;
