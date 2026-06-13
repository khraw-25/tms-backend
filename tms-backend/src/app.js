import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import {
  errorHandler,
  notFound,
  authenticate,
  requireVerifiedEmail,
} from "./core/middleware/index.js";

import authRoutes from "./modules/auth/core/auth.routes.js";
import userRoutes from "./modules/users/profile/profile.routes.js";
import organizationRoutes from "./modules/organizations/core/organization.routes.js";
import taskRoutes from "./modules/projects/tasks/core/task.routes.js";
import commentRoutes from "./modules/projects/tasks/comments/comment.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";

const app = express();

// MIDDLEWARE
app.use(helmet());
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(morgan("dev"));

// HEALTH CHECK
app.get("/api/v1/health", (req, res) => {
  res.json({ status: "ok", message: "TeamLab API is running" });
});

// PUBLIC AUTH ROUTES (includes 2FA & email verification routes nested inside)
app.use("/api/v1/auth", authRoutes);

// PROTECTED ROUTES - AUTHENTICATION REQUIRED
app.use("/api/v1/users", authenticate, userRoutes);

// PROTECTED ROUTES - AUTHENTICATION + VERIFIED EMAIL
app.use(
  "/api/v1/organizations",
  authenticate,
  requireVerifiedEmail,
  organizationRoutes
);

// PROTECTED ROUTES - AUTHENTICATION + VERIFIED EMAIL + TASK ACCESS
app.use("/api/v1/tasks", authenticate, requireVerifiedEmail, taskRoutes);

// PROTECTED ROUTES - AUTHENTICATION + VERIFIED EMAIL + COMMENT ACCESS
app.use("/api/v1/comments", authenticate, requireVerifiedEmail, commentRoutes);

// PROTECTED ROUTES - AUTHENTICATION + VERIFIED EMAIL + NOTIFICATION ACCESS
app.use(
  "/api/v1/notifications",
  authenticate,
  requireVerifiedEmail,
  notificationRoutes
);

// ERROR HANDLER
app.use(notFound);
app.use(errorHandler);

export default app;
