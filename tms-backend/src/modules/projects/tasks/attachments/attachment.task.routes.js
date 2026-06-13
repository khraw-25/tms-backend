import { Router } from "express";
import { z } from "zod";
import {
  upload,
  validateUpload,
  UPLOAD_TYPES,
} from "../../../../core/upload/index.js";
import {
  uploadTaskAttachmentController,
  listTaskAttachmentsController,
  deleteAttachmentController,
} from "./attachment.controller.js";

import { validate } from "../../../../core/middleware/index.js";
import { idSchema } from "../../../../core/validation/index.js";
import { paginationQuerySchema } from "../../../../core/pagination/pagination.validation.js";

import {
  requireTaskAccess,
  requireActiveProject,
  requireActiveTask,
} from "../../../../core/middleware/index.js";

const router = Router({ mergeParams: true });

// Schemas scoped to the task-mounted path (only taskId is present in URL)
const taskParamSchema = {
  params: z.object({ taskId: idSchema }).strict(),
};
const listSchema = {
  params: z.object({ taskId: idSchema }).strict(),
  query: paginationQuerySchema,
};
const deleteSchema = {
  params: z.object({ taskId: idSchema, fileId: idSchema }).strict(),
};

// ! UPLOAD ATTACHMENT ROUTE
router.post(
  "/",
  validate(taskParamSchema),
  requireTaskAccess,
  requireActiveProject,
  requireActiveTask,
  upload.array("files", 5), // allow up to 5 files
  validateUpload(UPLOAD_TYPES.ATTACHMENT),
  uploadTaskAttachmentController
);

// ! LIST ATTACHMENTS ROUTE
router.get(
  "/",
  validate(listSchema),
  requireTaskAccess,
  listTaskAttachmentsController
);

// ! DELETE ATTACHMENT ROUTE
router.delete(
  "/:fileId",
  validate(deleteSchema),
  requireTaskAccess,
  requireActiveProject,
  requireActiveTask,
  deleteAttachmentController
);

export default router;
