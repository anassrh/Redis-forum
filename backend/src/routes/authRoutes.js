import { Router } from "express";
import authMiddleware from "../middleware/auth.js";
import { login, logout, me, register } from "../controllers/authController.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", authMiddleware, me);

export default router;
