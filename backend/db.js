import net from "node:net";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

net.setDefaultAutoSelectFamily(false);

const globalForPrisma = globalThis;
const connectionString =
  process.env.DATABASE_URL?.trim() || process.env.DIRECT_URL?.trim();

if (!connectionString) {
  throw new Error("DATABASE_URL or DIRECT_URL is required to connect to PostgreSQL.");
}

const adapter = new PrismaPg({
  connectionString,
});

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
