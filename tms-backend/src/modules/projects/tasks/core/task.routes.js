import { Router } from "express";
import {
  getTaskController,
  updateTaskController,
  deleteTaskController,
  assignTaskController,
  updateTaskStatusController,
  archiveTaskController,
  unarchiveTaskController,
} from "./task.controller.js";

import {
  updateTaskSchema,
  assignTaskSchema,
  getTaskSchema,
  deleteTaskSchema,
  updateTaskStatusSchema,
  archiveTaskSchema,
  unarchiveTaskSchema,
} from "./task.validation.js";

import {
  validate,
  requireProjectRole,
  requireActiveProject,
  requireTaskAccess,
  requireActiveTask,
} from "../../../../core/middleware/index.js";

import taskActivityRoutes from "../../../../core/activity/task.activity.routes.js";
import taskCommentsRoutes from "../comments/comment.task.routes.js";
import attachmentTaskRoutes from "../attachments/attachment.task.routes.js";

const router = Router({ mergeParams: true });

// ! TASK-BASED ROUTES (need taskId in params)
//  GET TASK
router.get(
  "/:taskId",
  validate(getTaskSchema),
  requireTaskAccess,
  getTaskController
);

//  UPDATE TASK
router.patch(
  "/:taskId",
  validate(updateTaskSchema),
  requireTaskAccess,
  requireActiveProject,
  requireActiveTask,
  updateTaskController
);

//  DELETE TASK
router.delete(
  "/:taskId",
  validate(deleteTaskSchema),
  requireTaskAccess,
  requireActiveProject,
  requireActiveTask,
  requireProjectRole(["ADMIN"]),
  deleteTaskController
);

// ! ACTION ROUTES
//  ASSIGN TASK
router.patch(
  "/:taskId/assign",
  validate(assignTaskSchema),
  requireTaskAccess,
  requireActiveProject,
  requireActiveTask,
  assignTaskController
);

//  UPDATE TASK STATUS
router.patch(
  "/:taskId/status",
  validate(updateTaskStatusSchema),
  requireTaskAccess,
  requireActiveProject,
  requireActiveTask,
  updateTaskStatusController
);

//  ARCHIVE TASK
router.patch(
  "/:taskId/archive",
  validate(archiveTaskSchema),
  requireTaskAccess,
  requireActiveProject,
  requireActiveTask,
  requireProjectRole(["ADMIN"]),
  archiveTaskController
);

// UNARCHIVE TASK
router.patch(
  "/:taskId/unarchive",
  validate(unarchiveTaskSchema),
  requireTaskAccess,
  requireProjectRole(["ADMIN"]),
  unarchiveTaskController
);

// TASK ACTIVITY
router.use("/:taskId/activities", taskActivityRoutes);

// TASK COMMENTS (list, create on /tasks/:taskId/comments)
router.use("/:taskId/comments", taskCommentsRoutes);

// TASK ATTACHMENTS
router.use("/:taskId/attachments", attachmentTaskRoutes);

export default router;
