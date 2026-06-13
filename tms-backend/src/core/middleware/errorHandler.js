import { NODE_ENV } from "../config/env.js";
import { ApiError } from "../utils/index.js";

const isDev = NODE_ENV === "development";

/**
 * Detect when the database is unreachable (DNS / network / connection).
 * We never want to leak Prisma stack traces to the client.
 */
const isDatabaseUnreachable = err => {
  const msg = (err?.message || "").toString();
  const code = err?.code || "";
  return (
    code === "ENOTFOUND" ||
    code === "ECONNREFUSED" ||
    code === "ETIMEDOUT" ||
    code === "EAI_AGAIN" ||
    code === "ENETUNREACH" ||
    code === "P1001" || // Prisma: can't reach database
    code === "P1002" || // Prisma: timed out
    code === "P1008" || // Prisma: operations timed out
    code === "P1017" || // Prisma: server closed connection
    msg.includes("ENOTFOUND") ||
    msg.includes("ECONNREFUSED") ||
    msg.includes("getaddrinfo") ||
    msg.includes("All attempts to open a WebSocket") ||
    msg.includes("fetch failed")
  );
};

const errorHandler = (err, req, res, next) => {
  // Full error log on the server only (never sent to client)
  console.error("ERROR:", {
    message: err.message,
    code: err.code,
    name: err.name,
  });
  if (isDev) console.error(err.stack);

  // ======================================================
  // DATABASE UNREACHABLE — friendly 503
  // ======================================================
  if (isDatabaseUnreachable(err)) {
    return res.status(503).json({
      success: false,
      code: "DATABASE_UNREACHABLE",
      message:
        "We can't reach the database right now. Please check your internet connection and try again.",
      errors: null,
    });
  }

  // ======================================================
  // CUSTOM API ERROR
  // ======================================================
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors || null,
    });
  }

  // ======================================================
  // PRISMA KNOWN ERRORS
  // ======================================================
  if (err.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "Duplicate value detected",
      errors: isDev ? err.meta?.target : null,
    });
  }
  if (err.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Resource not found",
      errors: null,
    });
  }
  if (err.name === "PrismaClientValidationError") {
    return res.status(400).json({
      success: false,
      message: "Invalid data provided",
      errors: null,
    });
  }
  // Other PrismaClientKnownRequestError or unknown / initialization errors
  if (
    err.name === "PrismaClientKnownRequestError" ||
    err.name === "PrismaClientUnknownRequestError" ||
    err.name === "PrismaClientInitializationError" ||
    err.name === "PrismaClientRustPanicError"
  ) {
    return res.status(503).json({
      success: false,
      code: "DATABASE_UNREACHABLE",
      message:
        "Database is temporarily unavailable. Please try again in a moment.",
      errors: null,
    });
  }

  // ======================================================
  // ZOD
  // ======================================================
  if (err.name === "ZodError") {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: err.errors,
    });
  }

  // ======================================================
  // FALLBACK — never leak internal details
  // ======================================================
  const statusCode = err.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? "Something went wrong" : err.message,
    errors: null,
  });
};

export default errorHandler;
