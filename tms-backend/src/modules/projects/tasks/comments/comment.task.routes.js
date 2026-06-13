import { Router } from "express";
import { z } from "zod";
import {
  createCommentController,
  listCommentsController,
  updateCommentController,
  deleteCommentController,
} from "./comment.controller.js";

import {
  validate,
  requireTaskAccess,
  requireActiveProject,
  requireActiveTask,
  requireCommentAccess,
} from "../../../../core/middleware/index.js";

import {
  commentContentSchema,
  idSchema,
} from "../../../../core/validation/index.js";
import { paginationQuerySchema } from "../../../../core/pagination/pagination.validation.js";

const router = Router({ mergeParams: true });

// Simpler schemas for task-mounted comment routes (params already validated upstream)
const taskParamSchema = {
  params: z.object({ taskId: idSchema }).strict(),
};
const createSchema = {
  params: z.object({ taskId: idSchema }).strict(),
  body: z.object({ content: commentContentSchema }).strict(),
};
const listSchema = {
  params: z.object({ taskId: idSchema }).strict(),
  query: paginationQuerySchema,
};
const updateSchema = {
  params: z.object({ taskId: idSchema, commentId: idSchema }).strict(),
  body: z.object({ content: commentContentSchema }).strict(),
};
const deleteSchema = {
  params: z.object({ taskId: idSchema, commentId: idSchema }).strict(),
};

// LIST COMMENTS
router.get(
  "/",
  validate(listSchema),
  requireTaskAccess,
  listCommentsController
);

// CREATE COMMENT
router.post(
  "/",
  validate(createSchema),
  requireTaskAccess,
  requireActiveProject,
  requireActiveTask,
  createCommentController
);

// UPDATE COMMENT
router.patch(
  "/:commentId",
  validate(updateSchema),
  requireCommentAccess,
  requireActiveProject,
  requireActiveTask,
  updateCommentController
);

// DELETE COMMENT
router.delete(
  "/:commentId",
  validate(deleteSchema),
  requireCommentAccess,
  requireActiveProject,
  requireActiveTask,
  deleteCommentController
);

export default router;
