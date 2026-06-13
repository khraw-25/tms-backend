import { Router } from "express";
import { validate } from "../../core/middleware/index.js";
import {
  listNotificationsController,
  markNotificationAsReadController,
  markAllNotificationsAsReadController,
} from "./notification.controller.js";
import {
  notificationIdParamSchema,
  listNotificationsQuerySchema,
} from "./notification.validation.js";
import { notificationStreamController } from "./sse/sse.controller.js";

const router = Router();

// GET NOTIFICATIONS
router.get(
  "/",
  validate(listNotificationsQuerySchema),
  listNotificationsController
);

// SSE STREAM (both paths supported)
router.get("/stream", notificationStreamController);
router.get("/sse", notificationStreamController);

// MARK ALL AS READ
router.patch("/read-all", markAllNotificationsAsReadController);

// MARK ONE AS READ
router.patch(
  "/:notificationId/read",
  validate(notificationIdParamSchema),
  markNotificationAsReadController
);

export default router;
