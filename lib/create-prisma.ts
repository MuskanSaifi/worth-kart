import "dotenv/config";
import { PrismaClient } from "@/app/generated/prisma/client";
import generated from "@/lib/mongo-hosts.generated.json";
import { applyGeneratedMongoHosts } from "@/lib/mongo-url";

export function createPrismaClient(): PrismaClient {
  let datasourceUrl = process.env.DATABASE_URL || "";
  if (datasourceUrl && generated.hosts?.length) {
    datasourceUrl = applyGeneratedMongoHosts(datasourceUrl, generated);
    process.env.DATABASE_URL = datasourceUrl;
    console.info(`[prisma] using ${generated.hosts.length} pre-resolved Mongo hosts`);
  }
  return new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);
}
