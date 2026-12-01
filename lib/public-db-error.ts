export function publicDbError(error: unknown): string {
  const raw = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return raw
    .replace(/mongodb(\+srv)?:\/\/[^\s"'`]+/gi, "mongodb://***")
    .replace(/password[=:][^\s&]+/gi, "password=***")
    .slice(0, 400);
}
