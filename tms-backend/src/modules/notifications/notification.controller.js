import { asyncHandler, ApiResponse } from "../../core/utils/index.js";
import {
  listNotificationsService,
  markNotificationAsReadService,
  markAllNotificationsAsReadService,
} from "./notification.service.js";

// ! LIST NOTIFICATIONS CONTROLLER
export const listNotificationsController = asyncHandler(async (req, res) => {
  const result = await listNotificationsService(req.user.id, req.query);

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Notifications retrieved"));
});

// ! MARK NOTIFICATION AS READ CONTROLLER
export const markNotificationAsReadController = asyncHandler(
  async (req, res) => {
    const { notificationId } = req.params;

    await markNotificationAsReadService(notificationId, req.user.id);

    return res
      .status(200)
      .json(new ApiResponse(200, null, "Notification marked as read"));
  }
);

// ! MARK ALL NOTIFICATIONS AS READ CONTROLLER
export const markAllNotificationsAsReadController = asyncHandler(
  async (req, res) => {
    await markAllNotificationsAsReadService(req.user.id);
    return res
      .status(200)
      .json(new ApiResponse(200, null, "All notifications marked as read"));
  }
);
