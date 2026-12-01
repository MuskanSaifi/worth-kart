import "dotenv/config";
import { PrismaClient } from "@/app/generated/prisma/client";

export function createPrismaClient(): PrismaClient {
  const datasourceUrl = process.env.DATABASE_URL;
  return new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);
}
