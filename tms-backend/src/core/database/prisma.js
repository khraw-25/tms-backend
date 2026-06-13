import { PrismaClient } from "../../generated/prisma/index.js";
import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { DATABASE_URL, NODE_ENV } from "../config/env.js";

// Configure WebSocket for Node.js environment
neonConfig.webSocketConstructor = ws;

// instantiate Neon adapter using the pooled URL
const adapter = new PrismaNeon({
  connectionString: DATABASE_URL,
});

// initialize prisma client with adapter
const prisma = new PrismaClient({
  adapter,
  log: NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});

export default prisma;
