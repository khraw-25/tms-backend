import prisma from "../../core/database/prisma.js";

// ! CREATE NOTIFICATION
export const createNotification = data => {
  return prisma.notification.create({ data });
};

// ! GET USER NOTIFICATIONS WITH PAGINATION
export const findUserNotifications = ({ userId, skip = 0, limit = 20 }) => {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    skip,
    take: limit,
  });
};

// ! COUNT USER NOTIFICATIONS
export const countUserNotifications = userId => {
  return prisma.notification.count({
    where: { userId },
  });
};

// ! COUNT UNREAD NOTIFICATIONS
export const countUnreadNotifications = userId => {
  return prisma.notification.count({
    where: { userId, isRead: false },
  });
};

// ! MARK AS READ
export const markNotificationAsRead = (notificationId, userId) => {
  return prisma.notification.update({
    where: { id: notificationId, userId },
    data: { isRead: true },
  });
};

// ! MARK ALL AS READ
export const markAllNotificationsAsRead = userId => {
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
};
