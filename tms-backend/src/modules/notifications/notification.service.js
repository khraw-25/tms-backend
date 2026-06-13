import {
  createNotification,
  findUserNotifications,
  countUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  countUnreadNotifications,
} from "./notification.repository.js";

import {
  getPagination,
  buildPaginationMeta,
} from "../../core/pagination/pagination.utils.js";

import { sendToUser } from "./sse/sse.manager.js";

import { ApiError } from "../../core/utils/index.js";

// ! CREATE NOTIFICATION SERVICE
export const createNotificationService = async data => {
  if (!data.userId) {
    throw new ApiError(400, "UserId is required");
  }

  const notification = await createNotification(data);

  // Send real-time update to user via SSE
  sendToUser(data.userId, notification);

  return notification;
};

// ! LIST NOTIFICATIONS SERVICE
export const listNotificationsService = async (userId, query) => {
  const pagination = getPagination(query);

  const [notifications, total, unread] = await Promise.all([
    findUserNotifications({
      userId,
      skip: pagination.skip,
      limit: pagination.limit,
    }),
    countUserNotifications(userId),
    countUnreadNotifications(userId),
  ]);

  const paginationMeta = buildPaginationMeta({
    total,
    page: pagination.page,
    limit: pagination.limit,
  });

  return {
    notifications,
    unread,
    pagination: paginationMeta,
  };
};

// ! MARK NOTIFICATION AS READ SERVICE
export const markNotificationAsReadService = async (notificationId, userId) => {
  return markNotificationAsRead(notificationId, userId);
};

// ! MARK ALL NOTIFICATIONS AS READ SERVICE
export const markAllNotificationsAsReadService = async userId => {
  return markAllNotificationsAsRead(userId);
};
