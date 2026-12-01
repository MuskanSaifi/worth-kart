export async function register() {
  // Mongo Atlas hosts are resolved at build time into
  // lib/mongo-hosts.generated.json. Do not rewrite DATABASE_URL here —
  // a second rewrite of mongodb://ip,ip,ip throws Invalid URL and 500s the site.
}
