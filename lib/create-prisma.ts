import "dotenv/config";
import { PrismaClient } from "@/app/generated/prisma/client";
import generated from "@/lib/mongo-hosts.generated.json";
import { applyGeneratedMongoHosts } from "@/lib/mongo-url";

export function createPrismaClient(): PrismaClient {
  try {
    let datasourceUrl = process.env.DATABASE_URL || "";
    if (datasourceUrl.startsWith("mongodb+srv://") && generated.hosts?.length) {
      datasourceUrl = applyGeneratedMongoHosts(datasourceUrl, generated);
      console.info(`[prisma] using ${generated.hosts.length} pre-resolved Mongo hosts`);
    }
    return new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);
  } catch (error) {
    console.error("[prisma] client setup failed, using default datasource", error);
    return new PrismaClient();
  }
}
