import { Router } from "express";
import authMiddleware from "../middleware/auth.js";
import { online } from "../controllers/userController.js";

const router = Router();

router.get("/online", authMiddleware, online);

export default router;
