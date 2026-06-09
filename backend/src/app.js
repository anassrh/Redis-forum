import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { waitForRedisConnection } from "./config/redis.js";
import { startExternalMessagesSubscriber } from "./services/externalMessagesPubSubService.js";
import authMiddleware from "./middleware/auth.js";
import authRoutes from "./routes/authRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import threadRoutes from "./routes/threadRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { debugRealtime, notificationsStream } from "./controllers/userController.js";
import { debugAuth } from "./controllers/authController.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/threads", threadRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/users", userRoutes);
app.get("/api/notifications/stream", authMiddleware, notificationsStream);
app.get("/api/debug/realtime/:threadId", authMiddleware, debugRealtime);
app.get("/api/debug/auth", authMiddleware, debugAuth);

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found." });
});

app.use((error, _req, res, _next) => {
  console.error("Unhandled error:", error.message);
  res.status(500).json({ message: "Internal server error." });
});

async function startServer() {
  try {
    await waitForRedisConnection();

    const server = app.listen(port, () => {
      console.log(`Backend server running on http://localhost:${port}`);
      startExternalMessagesSubscriber();
    });

    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(
          `[Backend] Port ${port} is already in use. Stop the other Node/backend instance or set PORT in .env.\n` +
            `Check PID: netstat -ano | findstr :${port}\n` +
            `Kill:      taskkill /PID <pid> /F`
        );
      } else {
        console.error("[Backend] HTTP server error:", err.message);
      }
      process.exit(1);
    });
  } catch (error) {
    console.error("Failed to start server because Redis is unavailable:", error.message);
    process.exit(1);
  }
}

startServer();
