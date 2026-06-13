import prisma from "../../../core/database/prisma.js";
import { getTrustedDeviceExpiry } from "./trusted-device.utils.js";

// ! FIND TRUSTED DEVICE
export const findTrustedDevice = async (userId, deviceId) => {
  return prisma.trustedDevice.findUnique({
    where: {
      userId_deviceId: {
        userId,
        deviceId,
      },
    },
  });
};

// ! CREATE TRUSTED DEVICE
export const upsertTrustedDevice = async data => {
  return prisma.trustedDevice.upsert({
    where: {
      userId_deviceId: {
        userId: data.userId,
        deviceId: data.deviceId,
      },
    },

    update: {
      fingerprint: data.fingerprint,
      expiresAt: getTrustedDeviceExpiry(),
      lastUsedAt: new Date(),
    },

    create: {
      ...data,
      expiresAt: getTrustedDeviceExpiry(),
      lastUsedAt: new Date(),
    },
  });
};

// ! DELETE DEVICE
export const deleteTrustedDevice = id => {
  return prisma.trustedDevice.delete({
    where: {
      id,
    },
  });
};

// ! DELETE ALL TRUSTED DEVICES FOR USER
export const deleteTrustedDevices = userId => {
  return prisma.trustedDevice.deleteMany({
    where: { userId },
  });
};

// ! TOUCH DEVICE
export const touchTrustedDevice = id => {
  return prisma.trustedDevice.update({
    where: {
      id,
    },

    data: {
      lastUsedAt: new Date(),
    },
  });
};
