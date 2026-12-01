export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { resolveMongoUrl } = await import("./lib/mongo-url");
  const current = process.env.DATABASE_URL || "";
  if (!current) return;

  const rewritten = await resolveMongoUrl(current);
  if (rewritten) {
    process.env.DATABASE_URL = rewritten;
  }
}
