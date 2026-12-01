import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outFile = join(root, "lib", "mongo-hosts.generated.json");

try {
  const envFile = readFileSync(join(root, ".env"), "utf8");
  for (const line of envFile.split(/\r?\n/)) {
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const i = line.indexOf("=");
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
} catch {
  // Hostinger injects env; local .env is optional
}

const empty = {
  hosts: [],
  replicaSet: "",
  authSource: "admin",
  db: "worthkart",
};

const url = process.env.DATABASE_URL || "";

function isIp(hostname) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
}

async function doh(name, type) {
  const endpoints = [
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
    `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`,
  ];
  let lastError;
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, { headers: { Accept: "application/dns-json" } });
      if (!res.ok) throw new Error(`DoH ${res.status}`);
      const json = await res.json();
      if (json.Answer?.length) return json.Answer;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`DoH lookup failed for ${type} ${name}`);
}

async function main() {
  if (!url.startsWith("mongodb+srv://") && !url.startsWith("mongodb://")) {
    writeFileSync(outFile, JSON.stringify(empty, null, 2));
    console.log("[mongo-hosts] no DATABASE_URL, wrote empty hosts");
    return;
  }

  if (url.startsWith("mongodb://") && isIp(new URL(url).hostname)) {
    writeFileSync(outFile, JSON.stringify(empty, null, 2));
    console.log("[mongo-hosts] DATABASE_URL already uses IPs");
    return;
  }

  const parsed = new URL(url);
  const srvAnswers = await doh(`_mongodb._tcp.${parsed.hostname}`, "SRV");
  const srv = srvAnswers
    .map((answer) => {
      const parts = String(answer.data || "").trim().split(/\s+/);
      if (parts.length < 4) return null;
      const hostname = parts[3].replace(/\.$/, "");
      return {
        priority: Number(parts[0]) || 0,
        weight: Number(parts[1]) || 0,
        port: Number(parts[2]) || 27017,
        hostname,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.priority - b.priority || b.weight - a.weight);

  const hosts = [];
  for (const row of srv) {
    const answers = await doh(row.hostname, "A");
    const ip = answers.map((item) => item.data || "").find((value) => isIp(value));
    if (!ip) throw new Error(`No A record for ${row.hostname}`);
    const host = `${ip}:${row.port}`;
    if (!hosts.includes(host)) hosts.push(host);
  }

  let replicaSet = parsed.searchParams.get("replicaSet") || "";
  let authSource = parsed.searchParams.get("authSource") || "admin";
  try {
    const txt = (await doh(parsed.hostname, "TXT"))
      .map((row) => String(row.data || "").replace(/^"|"$/g, ""))
      .join("");
    const txtParams = new URLSearchParams(txt.replace(/"/g, ""));
    replicaSet = replicaSet || txtParams.get("replicaSet") || "";
    authSource = authSource || txtParams.get("authSource") || "admin";
  } catch {
    // optional
  }

  const db = decodeURIComponent(parsed.pathname.replace(/^\//, "") || "worthkart");
  const generated = { hosts, replicaSet, authSource, db };
  writeFileSync(outFile, JSON.stringify(generated, null, 2));
  console.log(`[mongo-hosts] wrote ${hosts.length} Atlas IPs for Prisma`);
}

main().catch((error) => {
  console.error("[mongo-hosts] resolve failed:", error instanceof Error ? error.message : error);
  if (url.startsWith("mongodb+srv://")) process.exit(1);
  writeFileSync(outFile, JSON.stringify(empty, null, 2));
});
