import { Resolver } from "node:dns/promises";

const resolver = new Resolver();
resolver.setServers(["8.8.8.8", "1.1.1.1"]);

/**
 * Prisma's Mongo engine uses a strict DNS parser that crashes on some hosts
 * (Hostinger resolv.conf "option not recognized"). Resolve SRV/A with Node
 * against public DNS, then connect via IPs so the Rust engine never parses
 * resolv.conf.
 */
export async function resolveMongoUrl(url: string): Promise<string> {
  if (!url) return url;

  try {
    if (url.startsWith("mongodb+srv://")) {
      return await fromSrv(url);
    }
    if (url.startsWith("mongodb://")) {
      return await fromStandard(url);
    }
  } catch (error) {
    console.error(
      "[mongo-url] DNS rewrite failed, using original DATABASE_URL:",
      error instanceof Error ? error.message : error
    );
  }
  return url;
}

async function fromSrv(url: string): Promise<string> {
  const parsed = new URL(url);
  const srv = await resolver.resolveSrv(`_mongodb._tcp.${parsed.hostname}`);
  if (!srv.length) return url;

  const hosts = await hostsToIps(
    srv
      .sort((a, b) => a.priority - b.priority || b.weight - a.weight)
      .map((record) => ({ hostname: trimDot(record.name), port: record.port }))
  );

  let replicaSet = parsed.searchParams.get("replicaSet") ?? undefined;
  let authSource = parsed.searchParams.get("authSource") ?? undefined;
  try {
    const txt = (await resolver.resolveTxt(parsed.hostname)).flat().join("");
    const txtParams = new URLSearchParams(txt.replace(/"/g, ""));
    replicaSet = replicaSet || txtParams.get("replicaSet") || undefined;
    authSource = authSource || txtParams.get("authSource") || undefined;
  } catch {
    // TXT is optional; replica set name may already be on the URL.
  }

  return buildUrl(parsed, hosts, { replicaSet, authSource });
}

async function fromStandard(url: string): Promise<string> {
  const parsed = new URL(url);
  if (isIp(parsed.hostname) && !parsed.port) return url;

  const hostParts = `${parsed.hostname}${parsed.port ? `:${parsed.port}` : ""}`
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  // URL() only exposes the first host. Keep original host list from the raw URL.
  const rawHosts = hostsFromMongodbUrl(url);
  const entries = (rawHosts.length ? rawHosts : hostParts).map((part) => {
    const [hostname, port] = splitHost(part);
    return { hostname, port: port ? Number(port) : 27017 };
  });

  if (entries.every((entry) => isIp(entry.hostname))) return url;

  const hosts = await hostsToIps(entries);
  return buildUrl(parsed, hosts, {
    replicaSet: parsed.searchParams.get("replicaSet") || undefined,
    authSource: parsed.searchParams.get("authSource") || undefined,
  });
}

function hostsFromMongodbUrl(url: string): string[] {
  const withoutProtocol = url.replace(/^mongodb\+srv:\/\//i, "").replace(/^mongodb:\/\//i, "");
  const at = withoutProtocol.lastIndexOf("@");
  const afterAuth = at >= 0 ? withoutProtocol.slice(at + 1) : withoutProtocol;
  const slash = afterAuth.search(/[/?]/);
  const hostSection = slash >= 0 ? afterAuth.slice(0, slash) : afterAuth;
  return hostSection.split(",").map((part) => part.trim()).filter(Boolean);
}

async function hostsToIps(hosts: { hostname: string; port: number }[]) {
  const resolved = await Promise.all(
    hosts.map(async ({ hostname, port }) => {
      if (isIp(hostname)) return `${hostname}:${port}`;
      const ips = await resolver.resolve4(hostname);
      if (!ips[0]) throw new Error(`No A record for ${hostname}`);
      return `${ips[0]}:${port}`;
    })
  );
  return [...new Set(resolved)];
}

function buildUrl(
  parsed: URL,
  hosts: string[],
  extra: { replicaSet?: string; authSource?: string }
) {
  const db = decodeURIComponent(parsed.pathname.replace(/^\//, "") || "worthkart");
  const params = new URLSearchParams();
  parsed.searchParams.forEach((value, key) => {
    if (key === "replicaSet" || key === "authSource") return;
    params.set(key, value);
  });
  params.set("ssl", "true");
  params.set("tls", "true");
  params.set("tlsAllowInvalidHostnames", "true");
  params.set("directConnection", "false");
  if (extra.authSource) params.set("authSource", extra.authSource);
  else if (!params.has("authSource")) params.set("authSource", "admin");
  if (extra.replicaSet) params.set("replicaSet", extra.replicaSet);

  const user = parsed.username
    ? `${encodeURIComponent(decodeURIComponent(parsed.username))}:`
    : "";
  const pass = parsed.password
    ? `${encodeURIComponent(decodeURIComponent(parsed.password))}@`
    : user
      ? "@"
      : "";
  const auth = user || parsed.password ? `${user}${pass}` : "";

  return `mongodb://${auth}${hosts.join(",")}/${db}?${params.toString()}`;
}

function splitHost(part: string): [string, string | undefined] {
  if (part.startsWith("[")) {
    const end = part.indexOf("]");
    return [part.slice(1, end), part.slice(end + 2) || undefined];
  }
  const idx = part.lastIndexOf(":");
  if (idx > 0 && part.includes(":") && !part.includes("::")) {
    return [part.slice(0, idx), part.slice(idx + 1)];
  }
  return [part, undefined];
}

function trimDot(name: string) {
  return name.endsWith(".") ? name.slice(0, -1) : name;
}

function isIp(hostname: string) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
}
