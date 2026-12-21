import { Prisma, PrismaClient } from "@prisma/client";

// In development the client is kept on globalThis so hot reloads don't open new
// connections. We also remember which models it was built with: after a schema
// change (and `prisma generate`) a stale client would be missing the new tables,
// so it is replaced instead of reused.
const MODELS = Object.keys(Prisma.ModelName).join(",");

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaModels: string | undefined;
};

function createClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

const cached = globalForPrisma.prismaModels === MODELS ? globalForPrisma.prisma : undefined;
if (!cached && globalForPrisma.prisma) {
  void globalForPrisma.prisma.$disconnect().catch(() => {});
}

export const prisma = cached ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaModels = MODELS;
}
