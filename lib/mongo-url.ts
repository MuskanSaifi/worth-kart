/**
 * Prisma's Mongo engine crashes on Hostinger while parsing resolv.conf for
 * mongodb+srv DNS. Resolve SRV/A over HTTPS (no Node `dns` module, so webpack
 * can compile) and connect via IPs.
 */

type DohAnswer = { data?: string };

export async function resolveMongoUrl(url: string): Promise<string> {
  if (!url) return url;

  try {
    if (url.startsWith("mongodb+srv://")) return await fromSrv(url);
    if (url.startsWith("mongodb://")) return await fromStandard(url);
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
  const srvAnswers = await doh(`_mongodb._tcp.${parsed.hostname}`, "SRV");
  const srv = srvAnswers
    .map(parseSrv)
    .filter((row): row is { priority: number; weight: number; port: number; hostname: string } => Boolean(row))
    .sort((a, b) => a.priority - b.priority || b.weight - a.weight);

  if (!srv.length) throw new Error("No SRV records");

  const hosts = await hostsToIps(srv.map(({ hostname, port }) => ({ hostname, port })));

  let replicaSet = parsed.searchParams.get("replicaSet") ?? undefined;
  let authSource = parsed.searchParams.get("authSource") ?? undefined;
  try {
    const txt = (await doh(parsed.hostname, "TXT"))
      .map((row) => (row.data || "").replace(/^"|"$/g, ""))
      .join("");
    const txtParams = new URLSearchParams(txt.replace(/"/g, ""));
    replicaSet = replicaSet || txtParams.get("replicaSet") || undefined;
    authSource = authSource || txtParams.get("authSource") || undefined;
  } catch {
    // TXT is optional
  }

  return buildUrl(parsed, hosts, { replicaSet, authSource });
}

async function fromStandard(url: string): Promise<string> {
  const parsed = new URL(url);
  const rawHosts = hostsFromMongodbUrl(url);
  const entries = rawHosts.map((part) => {
    const [hostname, port] = splitHost(part);
    return { hostname, port: port ? Number(port) : 27017 };
  });

  if (!entries.length || entries.every((entry) => isIp(entry.hostname))) return url;

  const hosts = await hostsToIps(entries);
  return buildUrl(parsed, hosts, {
    replicaSet: parsed.searchParams.get("replicaSet") || undefined,
    authSource: parsed.searchParams.get("authSource") || undefined,
  });
}

async function hostsToIps(hosts: { hostname: string; port: number }[]) {
  const resolved = await Promise.all(
    hosts.map(async ({ hostname, port }) => {
      if (isIp(hostname)) return `${hostname}:${port}`;
      const answers = await doh(hostname, "A");
      const ip = answers.map((row) => row.data || "").find((value) => isIp(value));
      if (!ip) throw new Error(`No A record for ${hostname}`);
      return `${ip}:${port}`;
    })
  );
  return [...new Set(resolved)];
}

async function doh(name: string, type: "SRV" | "A" | "TXT"): Promise<DohAnswer[]> {
  const endpoints = [
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
    `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`,
  ];

  let lastError: unknown;
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, { headers: { Accept: "application/dns-json" } });
      if (!res.ok) throw new Error(`DoH ${res.status}`);
      const json = (await res.json()) as { Answer?: DohAnswer[] };
      if (json.Answer?.length) return json.Answer;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`DoH lookup failed for ${type} ${name}`);
}

function parseSrv(answer: DohAnswer) {
  const parts = (answer.data || "").trim().split(/\s+/);
  if (parts.length < 4) return null;
  const hostname = trimDot(parts[3]);
  if (!hostname) return null;
  return {
    priority: Number(parts[0]) || 0,
    weight: Number(parts[1]) || 0,
    port: Number(parts[2]) || 27017,
    hostname,
  };
}

function hostsFromMongodbUrl(url: string): string[] {
  const withoutProtocol = url.replace(/^mongodb\+srv:\/\//i, "").replace(/^mongodb:\/\//i, "");
  const at = withoutProtocol.lastIndexOf("@");
  const afterAuth = at >= 0 ? withoutProtocol.slice(at + 1) : withoutProtocol;
  const slash = afterAuth.search(/[/?]/);
  const hostSection = slash >= 0 ? afterAuth.slice(0, slash) : afterAuth;
  return hostSection.split(",").map((part) => part.trim()).filter(Boolean);
}

export type GeneratedMongoHosts = {
  hosts: string[];
  replicaSet?: string;
  authSource?: string;
  db?: string;
};

export function applyGeneratedMongoHosts(envUrl: string, generated: GeneratedMongoHosts): string {
  if (!envUrl || !generated.hosts?.length) return envUrl;
  if (!envUrl.startsWith("mongodb+srv://")) return envUrl;
  try {
    const parsed = new URL(envUrl);
    return buildUrl(parsed, generated.hosts, {
      replicaSet: generated.replicaSet,
      authSource: generated.authSource,
    });
  } catch (error) {
    console.error(
      "[mongo-url] could not apply generated hosts:",
      error instanceof Error ? error.message : error
    );
    return envUrl;
  }
}

function buildUrl(
  parsed: URL,
  hosts: string[],
  extra: { replicaSet?: string; authSource?: string }
) {
  const db = decodeURIComponent(parsed.pathname.replace(/^\//, "") || "worthkart");
  const params = new URLSearchParams();
  const allowed = new Set(["retryWrites", "w", "appName", "ssl", "authSource", "replicaSet"]);
  parsed.searchParams.forEach((value, key) => {
    if (allowed.has(key)) params.set(key, value);
  });
  params.set("ssl", "true");
  params.set("retryWrites", params.get("retryWrites") || "true");
  params.set("w", params.get("w") || "majority");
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
  if (idx > 0) return [part.slice(0, idx), part.slice(idx + 1)];
  return [part, undefined];
}

function trimDot(name: string) {
  return name.endsWith(".") ? name.slice(0, -1) : name;
}

function isIp(hostname: string) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
}
